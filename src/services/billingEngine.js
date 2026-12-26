import { round2 } from '../utils/units.js';

/**
 * Job Billing Calculation:
 * Never auto-charges disputed idle/stuck time unless explicitly approved.
 */
export function calculateJobBilling({
  billingUnit,
  agreedRate,
  startHourMeter,
  endHourMeter,
  idleHours = 0,
  chargeIdleApproved = false,
  areaCompletedAcres = 0,
  rentalDays = 1
}) {
  const start = Number(startHourMeter || 0);
  const end = Number(endHourMeter || 0);
  const idle = Math.max(0, Number(idleHours || 0));
  const engineHours = end > start ? round2(end - start) : 0;
  const billableHours = chargeIdleApproved ? engineHours : Math.max(0, round2(engineHours - idle));

  let billableUnits = 0;
  if (billingUnit === 'hour') billableUnits = billableHours;
  else if (billingUnit === 'acre') billableUnits = Math.max(0, Number(areaCompletedAcres || 0));
  else billableUnits = Math.max(1, Number(rentalDays || 1));

  const totalAmount = round2(billableUnits * Number(agreedRate || 0));
  return {
    engineHours,
    idleHours: idle,
    billableHours,
    billableUnits,
    totalAmount
  };
}

/**
 * Small tool return & ₹1,000 refundable deposit settlement.
 */
export function calculateToolSettlement({
  checkoutDate,
  expectedReturnDate,
  actualReturnDate,
  dailyRate = 300,
  depositAmount = 1000,
  lateFeePerDay = 150,
  damageCharge = 0
}) {
  const dOut = new Date(checkoutDate);
  const dExp = new Date(expectedReturnDate);
  const dAct = new Date(actualReturnDate || new Date());

  const msPerDay = 1000 * 60 * 60 * 24;
  const rentalDays = Math.max(1, Math.ceil((dAct - dOut) / msPerDay) + 1);
  const lateDays = Math.max(0, Math.floor((dAct - dExp) / msPerDay));

  const rentalCharge = round2(rentalDays * Number(dailyRate || 0));
  const lateCharge = round2(lateDays * Number(lateFeePerDay || 0));
  const damage = Math.max(0, round2(damageCharge || 0));
  const deposit = Math.max(0, round2(depositAmount || 0));

  const totalDeductions = round2(lateCharge + damage);
  const depositDeducted = Math.min(deposit, totalDeductions);
  const refundBalance = round2(Math.max(0, deposit - totalDeductions));
  const extraDue = round2(Math.max(0, totalDeductions - deposit));

  return {
    rentalDays,
    lateDays,
    rentalCharge,
    lateCharge,
    damageCharge: damage,
    depositAmount: deposit,
    depositDeducted,
    refundBalance,
    extraDue
  };
}

/**
 * Compute per-farmer outstanding balance from immutable ledger rows.
 */
export function computeFarmerBalance(farmerId, ledger) {
  return round2(
    (ledger || [])
      .filter((entry) => entry.farmer_id === farmerId)
      .reduce((sum, entry) => sum + Number(entry.debit || 0) - Number(entry.credit || 0), 0)
  );
}
