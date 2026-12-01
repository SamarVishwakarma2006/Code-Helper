function normalizeEmail(email) {
  return String(email ?? "").trim().toLowerCase();
}

function findAccountById(accounts, id) {
  return accounts.find((account) => account.id === id);
}

module.exports = { normalizeEmail, findAccountById };
