// The ledger and the flying counters use the same signed transaction amounts.
export const jaenSale = { resource: 'money', delta: 2 };
export const buyFood = { resource: 'money', delta: -1 };
export const packFood = { resource: 'provisions', delta: 1 };
export const customsDuty = { resource: 'money', delta: -1 };
export const granadaSale = { resource: 'money', delta: 6 };
export const shareFood = { resource: 'provisions', delta: -1 };

export function resourceText(resource, amount) {
  const unit = resource === 'money' ? 'credit' : 'ration';
  return amount + ' ' + unit + (amount === 1 ? '' : 's');
}
