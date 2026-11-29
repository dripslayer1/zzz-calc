import assert from 'node:assert/strict'
import { test } from 'node:test'
import { parseDiscText, parseStatLine } from './parse.ts'

test('clean disc details text', () => {
  const r = parseDiscText(`Woodpecker Electro [4]
Lv. 15/15
Main Stat
CRIT Rate 24%
Sub-Stats
CRIT DMG +2 14.4%
ATK +1 38
HP% 3%
PEN +3 36`)
  assert.equal(r.disc.set, 'Woodpecker Electro')
  assert.equal(r.disc.slot, 4)
  assert.equal(r.disc.rarity, 'S')
  assert.deepEqual(r.disc.main, { stat: 'critRate', value: 24 })
  assert.deepEqual(r.disc.subs, [
    { stat: 'critDmg', value: 14.4, rolls: 3 },
    { stat: 'atk', value: 38, rolls: 2 },
    { stat: 'hpPct', value: 3, rolls: 1 },
    { stat: 'pen', value: 36, rolls: 4 },
  ])
  assert.deepEqual(r.warnings, [])
})

test('messy OCR text: typos, O for 0, no headers, extra UI text', () => {
  const r = parseDiscText(`Equip  Upgrade  Lock
Yunkui Taies [1]
Lv.15/15
HP 2,2OO
ATK% 3%
CRIT Rate +1 4.8%
CRIT DMG 4.8%
DEF +2 45
Equipped by Yidhari`)
  assert.equal(r.disc.set, 'Yunkui Tales')
  assert.equal(r.disc.slot, 1)
  assert.deepEqual(r.disc.main, { stat: 'hp', value: 2200 })
  assert.equal(r.disc.subs.length, 4)
  assert.deepEqual(r.disc.subs[0], { stat: 'atkPct', value: 3, rolls: 1 })
  assert.deepEqual(r.disc.subs[3], { stat: 'def', value: 45, rolls: 3 })
  assert.ok(!r.warnings.some((w) => w.includes('set')), r.warnings.join('; '))
})

test('slot guessed from main stat; A-rank level', () => {
  const r = parseDiscText(`Swing Jazz
Lv. 12/12
Main Stat
Energy Regen 40%
Sub-Stats
ATK 13
DEF% 3.2%
Anomaly Proficiency +1 12`)
  assert.equal(r.disc.slot, 6)
  assert.equal(r.disc.rarity, 'A')
  assert.equal(r.disc.main.stat, 'energyRegenPct')
  assert.ok(!r.warnings.some((w) => w.includes('Slot')), r.warnings.join('; '))
})

test('element DMG main stat and PEN Ratio', () => {
  assert.deepEqual(parseStatLine('Ice DMG Bonus 30%'), { stat: 'iceDmg', value: 30 })
  assert.deepEqual(parseStatLine('PEN Ratio 24%'), { stat: 'penRatio', value: 24 })
  assert.deepEqual(parseStatLine('Anomaly Mastery 30%'), { stat: 'anomalyMastery', value: 30 })
})

test('lost decimal point and missing +N are fixed from roll values', () => {
  const r = parseDiscText(`Yunkui Tales [4]
Lv. 15/15
Main Stat
CRIT DMG 48%
Sub-Stats
CRIT Rate +2 72%
HP% 3%
ATK 38
PEN 9`)
  assert.deepEqual(r.disc.subs[0], { stat: 'critRate', value: 7.2, rolls: 3 })
  assert.deepEqual(r.disc.subs[2], { stat: 'atk', value: 38, rolls: 2 })
  assert.deepEqual(r.warnings, [])
})

test('real recording: "7.2%" read as "71.2" is corrected using the +N', () => {
  // OCR text from a real ZZZ recording (Thorned Rose [1]; game shows CRIT Rate +2 7.2%).
  const r = parseDiscText(`Thorned Rose [1]
Lv. 15/15
Main Stat
HP 2,200
Sub-Stats
ATK 3%
ATK 19
CRIT Rate +2 71.2%
DEF +3 19.2%`)
  assert.deepEqual(r.disc.subs, [
    { stat: 'atkPct', value: 3, rolls: 1 },
    { stat: 'atk', value: 19, rolls: 1 },
    { stat: 'critRate', value: 7.2, rolls: 3 },
    { stat: 'defPct', value: 19.2, rolls: 4 },
  ])
  assert.deepEqual(r.warnings, [])
})

// Exact OCR text from a real recording (2026-11-29) with long names that wrap onto two lines,
// and "[N]" sometimes missing. Checked by eye against the video frames.
const REAL_WRAPPED: [string, string, number][] = [
  ["Feathered Fate -3\nf/\nn@\n© Lv.15/15\nMain Stat\nHP 2,200\nSub-Stats\nATK 19\nAnomaly Proficiency +2 27\nATK +2 9%\nDEF 4.8%\n", "Feathered Fate", 1],
  ["Feathered Fate Fy\n— 4 ‘\nS fs\nSy\n© Lv.15/15\nMain Stat\nFire DMG Bonus 30%\nSub-Stats\nDEF 15\nCRIT Rate +1 4.8%\nAnomaly Proficiency +3 36\nHP 112\n", "Feathered Fate", 5],
  ["Wuthering Salon > |\nE) ’ (=\n=)\n© Lv.15/15\nMain Stat\nDEF 184\nSub-Stats\nCRIT DMG 4.8%\nAnomaly Proficiency +1 18\nATK #1 6%\nCRIT Rate +2 71.2%\n", "Wuthering Salon", 3],
  ["Notes From the 3\nChained [3] 2\nIc y\\ -\n3 ®\n© Lv.15/15\nMain Stat\nDEF 184\nSub-Stats\nAnomaly Proficiency +2 27\nHP 112\nATK +2 9%\nPEN 9\n", "Notes From the Chained", 3],
  ["White Water +f\nBallad [1] £3\n®0 Mt\n© Lv.15/15 |\nMain Stat\nHP 2,200\nSub-Stats\nCRIT Rate +2 7.2%\nATK +1 6%\nATK 19\nCRIT DMG +1 9.6%\n", "White Water Ballad", 1],
  ["Bunny in y\nWonderland [1] 5\ney f.\n1 ED\n© Lv.15/15\nMain Stat\nHP 2,200\nSub-Stats\nCRIT DMG +2 14.4%\nDEF +1 9.6%\nCRIT Rate 2.4%\nHP +1 6%\n", "Bunny in Wonderland", 1],
  ["Moonlight RN :\nLullaby [2] EC SF\nNZ J:\nBE\n© Lv.15/15\nMain Stat\nATK 316\nSub-Stats\nCRIT Rate +3 9.6%\nDEF 4.8%\nHP 112\nATK +1 6%\n", "Moonlight Lullaby", 2],
]

test('real recording: wrapped set names and slots read without warnings', () => {
  for (const [text, set, slot] of REAL_WRAPPED) {
    const r = parseDiscText(text)
    assert.equal(r.disc.set, set, text)
    assert.equal(r.disc.slot, slot, text)
    assert.deepEqual(r.warnings, [], `${set}: ${r.warnings.join('; ')}`)
  }
  // "ATK #1 6%" (+1 read as #1) and "71.2%" for 7.2% in the Wuthering Salon [3] text.
  const ws = parseDiscText(REAL_WRAPPED[2][0]).disc.subs
  assert.deepEqual(ws[2], { stat: 'atkPct', value: 6, rolls: 2 })
  assert.deepEqual(ws[3], { stat: 'critRate', value: 7.2, rolls: 3 })
})
