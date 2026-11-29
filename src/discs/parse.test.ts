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
  assert.ok(r.warnings.some((w) => w.includes('guessed slot 6')))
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
