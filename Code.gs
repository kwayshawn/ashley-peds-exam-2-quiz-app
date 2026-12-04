/**
 * Ashley Peds Exam 2 — Tracker (Google Apps Script)
 *
 * This is the "tracker" the quiz app talks to. It is a tiny backend that
 * lives in YOUR Google account, attached to a private Google Sheet.
 *
 * What it does:
 *   1. PIN lock — checks Ashley's and Kway's 4-digit codes. The codes are
 *      stored ONLY here, in this script's Script Properties (never in the
 *      quiz page, so nobody can read them out of the website).
 *   2. Shared memory — every answer is logged to the Sheet, so Ashley's
 *      progress (XP, streaks, retry pile, mastered questions) can be loaded
 *      on any device that opens the quiz link.
 *
 * The quiz page sends:
 *   POST {action:"verify", profile:"ashley"|"kway", pin:"1234"}
 *     -> {ok:true} or {ok:false}
 *   POST {name, role, set, questionId, chosen, correct, score, time}
 *     -> logs one answer row (fire-and-forget from the page)
 *   GET ?action=progress&name=Ashley
 *     -> {xp, streak, bestStreak, perQ, sessions, activity}
 *
 * SETUP (about 5 minutes, needs the Google account owner):
 *   1. Create a NEW Google Sheet (any name, e.g. "Ashley Quiz Tracker").
 *   2. In the Sheet: Extensions > Apps Script. Delete the default code,
 *      paste this whole file in, save.
 *   3. In Apps Script: Project Settings (gear icon) > Script Properties >
 *      Add:  PIN_ASHLEY = Ashley's 4-digit code
 *            PIN_KWAY   = Kway's 4-digit code
 *      (Type the codes YOU chose. Do not share them or put them in the repo.)
 *   4. Deploy > New deployment > Web app.
 *      Execute as: Me.  Who has access: Anyone.
 *      Copy the /exec URL.
 *   5. Give the /exec URL to Muse (or set window.API_URL to it in the quiz
 *      page). Until that URL is set, the app works exactly as before:
 *      tap-to-sign-in, progress saved on that device only.
 */

var SHEET_NAME = 'Activity';
var HEADERS = ['time', 'name', 'role', 'set', 'questionId', 'chosen', 'correct', 'score'];

function getSheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(SHEET_NAME);
  if (!sh) {
    sh = ss.insertSheet(SHEET_NAME);
    sh.appendRow(HEADERS);
  }
  return sh;
}

function jsonOut_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function doGet(e) {
  var action = (e && e.parameter && e.parameter.action) || '';
  if (action === 'progress') {
    return jsonOut_(buildProgress_(String(e.parameter.name || '')));
  }
  return jsonOut_({ ok: true, service: 'ashley-peds-exam2-tracker' });
}

function doPost(e) {
  var body = {};
  try { body = JSON.parse((e.postData && e.postData.contents) || '{}'); } catch (err) {}
  if (body.action === 'verify') {
    return jsonOut_(verifyPin_(String(body.profile || ''), String(body.pin || '')));
  }
  // Anything else with a questionId is an answer to log.
  if (body.questionId) {
    logAttempt_(body);
    return jsonOut_({ ok: true });
  }
  return jsonOut_({ ok: false, error: 'unknown request' });
}

function verifyPin_(profile, pin) {
  if (!pin) return { ok: false };
  var key = 'PIN_' + profile.toUpperCase();
  var props = PropertiesService.getScriptProperties();
  var expected = props.getProperty(key);
  if (!expected) return { ok: false, error: 'PIN not set for ' + profile };
  return { ok: String(pin) === String(expected) };
}

function logAttempt_(b) {
  var lock = LockService.getScriptLock();
  try { lock.waitLock(5000); } catch (err) {}
  try {
    getSheet_().appendRow([
      b.time || new Date().toISOString(),
      b.name || '',
      b.role || '',
      b.set || '',
      b.questionId || '',
      b.chosen || '',
      b.correct === true || b.correct === 'true' ? 'TRUE' : 'FALSE',
      (typeof b.score === 'number') ? b.score : ''
    ]);
  } finally {
    try { lock.releaseLock(); } catch (err2) {}
  }
}

function buildProgress_(name) {
  var sh = getSheet_();
  var rows = sh.getDataRange().getValues();
  var perQ = {};
  var activity = [];
  var xp = 0;
  var streak = 0, bestStreak = 0, run = 0;
  var days = {};
  for (var i = 1; i < rows.length; i++) {
    var r = rows[i];
    if (String(r[1]) !== name) continue;         // column B: name
    var qid = String(r[4]);
    var correct = (r[6] === true || String(r[6]).toUpperCase() === 'TRUE');
    var t = Date.parse(String(r[0]));
    if (!perQ[qid]) perQ[qid] = { seen: 0, right: 0, wrong: 0, mastered: false };
    perQ[qid].seen++;
    if (correct) { perQ[qid].right++; perQ[qid].mastered = true; run++; }
    else { perQ[qid].wrong++; perQ[qid].mastered = false; run = 0; }
    if (run > bestStreak) bestStreak = run;
    if (typeof r[7] === 'number' && r[7] > xp) xp = r[7];
    if (!isNaN(t)) days[new Date(t).toDateString()] = true;
    var gnum = qid.replace(/^g(\d+).*/, '$1');
    activity.push({ t: isNaN(t) ? Date.now() : t, qid: qid, group: 'Group ' + gnum, correct: correct });
  }
  streak = run;
  activity.sort(function (a, b) { return a.t - b.t; });
  if (activity.length > 50) activity = activity.slice(activity.length - 50);
  return {
    xp: xp,
    streak: streak,
    bestStreak: bestStreak,
    perQ: perQ,
    sessions: Object.keys(days).length,
    activity: activity
  };
}
