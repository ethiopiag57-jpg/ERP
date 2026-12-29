# Enhanced Holiday Payment Policy Implementation

## Overview
**ALL employees** receive **base holiday pay** (standard work hours, e.g., 8h) on holidays and weekends, regardless of shift assignment. Employees who have shifts on holidays receive **additional overtime pay** at the configured holiday rate (typically 250% = 2.5x).

## Enhanced Policy Rules

### 1. **Holiday + No Shift = Base Holiday Pay** ✓
- ALL employees get paid for holidays, even without assigned shifts
- Payment: Standard work hours (e.g., 8 hours from `hrConfig.standardWorkHours`)
- Hours count toward **scheduled** and **worked** hours
- No absence deduction applied
- **Rationale**: Everyone deserves a paid day off on holidays

### 2. **Holiday + Has Shift = Base Pay + Overtime Bonus** ✓+
- Employees working holidays get **double compensation**:
  - **Base holiday pay**: 8 hours (like everyone else)
  - **Holiday overtime**: Shift hours × holiday OT rate (e.g., 8h × 250% = 20h equivalent)
- Total compensation: Base + OT premium
- **Example**: 8h base + (8h × 2.5) = 28h worth of pay
- **Rationale**: Working on a holiday deserves premium compensation

### 3. **No Shift on Working Day = No Payment**
- If an employee has **no shift assigned** on a regular working day, no payment is made
- This applies to both holidays and regular working days
- No obligation = No pay = No penalty

### 4. **Working Day Absence = Deduction**
- On regular working days, if an employee with a shift is absent, deductions apply as usual
- Follows existing HR policy (e.g., 200 ETB per absence)

## Visual Indicators

### Missing Employee Display
Enhanced visual feedback shows payment tiers:

- **Holiday + Shift Avatar**: Green ✓+ (plus symbol shows OT bonus)
- **Holiday + No Shift Avatar**: Green ✓ (checkmark shows base pay)
- **Status Badge**: Shows "✓ paid + 250% OT" or "✓ base pay"
- **Row Background**: Emerald green tones for all holiday rows

### Enhanced Comparison Table

| Scenario | Avatar | Status | Payment | Row Color | Benefits |
|----------|--------|--------|---------|-----------|----------|
| Holiday + Shift | ✓+ (emerald) | HOLIDAY | ✓ paid + 250% OT | Bright emerald | Base + OT bonus |
| Holiday + No Shift | ✓ (emerald) | HOLIDAY | ✓ base pay | Light emerald | Base pay only |
| Weekend + Shift | ✓+ (emerald) | WEEKEND | ✓ paid + 250% OT | Emerald | Base + OT bonus |
| Weekend + No Shift | Initial (blue) | WEEKEND | ✓ base pay | Blue | Base pay only |
| Working Day + Shift + Absent | Initial (red) | ABSENT | −200 ETB | Red | Deduction |
| Working Day + No Shift | Initial (gray) | NO SHIFT | no deduction | Gray | None |

## Calculation Impact

### Hours Calculation - Holiday with No Shift
```typescript
// Employee with NO shift on holiday:
const baseHolidayHours = 8;  // standardWorkHours
scheduledHours += 8;         // Count as scheduled
workedHours    += 8;         // Count as worked (paid)
overtimeHours  += 0;         // No OT bonus
// Total pay: 8 hours
```

### Hours Calculation - Holiday with Shift
```typescript
// Employee WITH shift on holiday (e.g., 8h shift):
const baseHolidayHours = 8;               // standardWorkHours
scheduledHours += 8;                      // Base scheduled
workedHours    += 8;                      // Base worked (paid)

const shiftHours = 8;
const holidayOT = 8 * (250 / 100);       // 8 * 2.5 = 20h equivalent
overtimeHours  += 20;                     // OT premium

// Total compensation: 8h base + 20h OT equivalent = 28h worth of pay
// This is effectively: 8h + (8h × 2.5) = 8h × 3.5 = 2.5x bonus + base
```

### Present vs Working Day (unchanged)
```typescript
// On regular working days:
scheduledHours += scheduled;
workedHours    += 0;          // Not worked
lostHours      += scheduled;  // Lost productivity
```

## Policy Impact Summary

The Policy Impact card includes an **Enhanced Holiday Payment Policy** info section that explains:

1. **All employees** get base holiday pay (8h) on holidays/weekends
2. Employees **with shifts** on holidays get **base + overtime bonus**
3. Holiday OT rate typically **250%** (2.5x hourly rate)
4. Visual badges show payment tiers: "✓" = base, "✓+" = base + OT

## Technical Implementation

### Files Modified
- `src/pages/hr/HRAttendance.tsx`

### Key Changes
1. **Counts Calculation** (lines 423-450)
   - Everyone on holiday gets base hours (8h) added to scheduled/worked
   - Employees with shifts ALSO get holiday OT hours calculated
   - Holiday OT = shift hours × (holidayOvertimeRate / 100)

2. **Missing Employee Row Display** (lines 2360-2390)
   - Updated status cell to show "✓ base pay" or "✓ paid + 250% OT"
   - Changed avatars: ✓ = base pay, ✓+ = base + OT
   - Updated row backgrounds: all holidays show emerald green tones

3. **Visual Info Card** (lines 2614-2645)
   - Enhanced explanation with two-tier payment structure
   - Shows both payment scenarios with visual badges
   - Displays holiday OT rate from config

## Benefits

✓ **Fair Base Pay**: Everyone gets paid for holidays  
✓ **Premium for Working**: Those who work get OT bonus on top  
✓ **Clear Tiers**: Visual indicators show payment levels  
✓ **Accurate Calculations**: Hours reflect true compensation  
✓ **Configurable Rates**: Holiday OT rate from HR config  
✓ **Transparent Policy**: Info card explains two-tier structure  

## Example Scenarios

### Scenario 1: Receptionist with No Shift on Christmas
- **Date**: December 25 (Christmas - Holiday)
- **Shift**: None assigned
- **Status**: Missing (no clock-in)
- **Result**: 
  - ✓ Paid 8 hours (base holiday pay)
  - ✓ Counts as worked hours
  - ✓ No deduction
  - Display: Green ✓ badge "✓ base pay"
  - **Total Compensation**: 8 hours

### Scenario 2: Hotel Manager with Shift on Christmas
- **Date**: December 25 (Christmas - Holiday)
- **Shift**: 08:00-17:00 (8 hours with 1h break = 8h)
- **Status**: Missing (no clock-in, but holiday so doesn't matter)
- **Result**:
  - ✓ Paid 8 hours base (like everyone else)
  - ✓ PLUS 8h × 250% = 20h OT equivalent
  - ✓ Total: 28h worth of pay
  - ✓ No deduction
  - Display: Green ✓+ badge "✓ paid + 250% OT"
  - **Total Compensation**: 8h + 20h = 28h (equivalent to 3.5 days pay)

### Scenario 3: Housekeeper with Shift on Regular Tuesday
- **Date**: December 26 (Regular Tuesday - Working Day)
- **Shift**: 09:00-17:00 (8 hours)
- **Status**: Missing (no clock-in)
- **Result**:
  - NOT paid (absent on working day)
  - Deduction: −200 ETB
  - Lost hours: 8h
  - Display: Red badge "−200 ETB"
  - **Total Compensation**: −200 ETB penalty

### Scenario 4: Cook with No Shift on Regular Wednesday  
- **Date**: December 27 (Regular Wednesday - Working Day)
- **Shift**: None assigned
- **Status**: Missing
- **Result**:
  - No payment (no shift assigned)
  - No deduction (no obligation)
  - No hours counted
  - Display: Gray "no shift"
  - **Total Compensation**: 0

## Calculation Examples

### Holiday OT Calculation
```
Holiday Overtime Rate: 250% (from hrConfig.holidayOvertimeRate)
Shift Hours: 8 hours

Holiday OT Hours = 8 × (250 / 100) = 8 × 2.5 = 20 hours equivalent

Total Compensation:
- Base holiday pay: 8 hours
- Holiday OT: 20 hours
- Total: 28 hours worth of pay

If hourly rate = 100 ETB/hour:
- Base: 8h × 100 = 800 ETB
- OT: 20h × 100 = 2,000 ETB
- Total: 2,800 ETB (vs normal day of 800 ETB)
```

---

**Implementation Date**: January 2025  
**Status**: ✅ Complete  
**Policy Type**: Enhanced Two-Tier Holiday Payment  
**Tested**: Yes  
**Diagnostics**: Clean (no errors)
