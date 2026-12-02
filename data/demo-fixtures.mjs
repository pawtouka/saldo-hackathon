// Invented for the public demo. No imported records or real bank identifiers.
const year = 2026;
const cafe = 'BY00DEMO00000000000000000001';
const reserve = 'BY00DEMO00000000000000000002';
const workshop = 'BY00DEMO00000000000000000003';

const party = (id, name) => ({
  counterparty_id: id, name, unp: String(id).padStart(9, '0'),
  account: `BY00DEMO${String(100 + id).padStart(20, '0')}`,
  bank: 'Вымышленный Демо-банк', bic: 'DEMOBY00',
});

const suppliers = [
  party(81, 'Демо-Аренда'), party(82, 'Демо-Упаковка'), party(83, 'Демо-Связь'),
];

function workspace(id, name, accounts, balances, monthly) {
  const documents = [];
  for (let month = 1; month <= 11; month++) {
    for (const [supplier, amount, purpose, day] of monthly) {
      const date = `${String(day).padStart(2, '0')}.${String(month).padStart(2, '0')}.${year}`;
      const recipient = suppliers[supplier];
      const fields = {
        PAYMENT_PURPOSE: purpose,
        COMMON_COLUMNS_DOC_DATE: date,
        COMMON_COLUMNS_DATE_EXECUTION: date,
        COMMON_COLUMNS_CUSTOMER_ACCOUNT: accounts[0],
        COMMON_COLUMNS_CUSTOMER_CURRENCY_CODE: '933',
        COMMON_COLUMNS_CONTRAGENT: recipient.name,
        COMMON_COLUMNS_CONTRAGENT_IDENTIFICATION_NUMBER: recipient.unp,
        COMMON_COLUMNS_CONTRAGENT_ACCOUNT: recipient.account,
        COMMON_COLUMNS_CONTRAGENT_BANK_BIC: recipient.bic,
        COMMON_COLUMNS_AMOUNT: amount.toFixed(2),
      };
      documents.push({
        id: id * 100 + documents.length, clientId: id, docType: 'PAYDOCBY',
        serviceType: 'MOBILE_CLIENT', status: { id: 17041, name: 'Исполнен' }, isFavorite: false,
        attributes: Object.entries(fields).map(([enumName, value]) => ({ enumName, value })),
      });
    }
  }
  return {
    profile: {
      id, name, branch: 'Демо-филиал', unp: String(id).padStart(9, '0'),
      type: 'Юридическое лицо', accounts, demoExpenseHistoryFrom: `${year}-01-01`,
    },
    balances: Object.fromEntries(accounts.map((account, index) => [account, balances[index]])),
    counterparties: suppliers, documents,
  };
}

export const demoFixtures = {
  91001: workspace(91001, 'Демо-Кофейня', [cafe, reserve], ['14500.00', '7200.00'], [
    [0, 1150, 'Аренда помещения', 5], [1, 295, 'Поставка упаковки', 13], [2, 65, 'Услуги связи', 19],
  ]),
  91002: workspace(91002, 'Демо-Мастерская', [workshop], ['8100.00'], [
    [0, 890, 'Аренда мастерской', 7], [2, 75, 'Услуги связи', 22],
  ]),
};
