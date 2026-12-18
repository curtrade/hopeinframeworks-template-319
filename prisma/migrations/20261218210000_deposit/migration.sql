BEGIN;

LOCK TABLE users, accounts, transactions IN ACCESS EXCLUSIVE MODE;

-- reject fractional cents instead of silently rounding existing amounts
DO $$
BEGIN
  IF EXISTS (
    SELECT FROM transactions
    WHERE amount::text::numeric <> round(amount::text::numeric, 2)
       OR amount::text IN ('NaN', 'Infinity', '-Infinity')
  ) THEN
    RAISE EXCEPTION 'Invalid transaction precision';
  END IF;
END $$;

ALTER TABLE transactions
  ALTER COLUMN amount TYPE numeric(20, 2) USING amount::text::numeric,
  ADD COLUMN idempotency_key uuid;

CREATE UNIQUE INDEX transactions_idempotency_key_key ON transactions(idempotency_key);
CREATE INDEX users_name_idx ON users(name);
CREATE INDEX accounts_user_id_idx ON accounts(user_id);
CREATE INDEX transactions_account_from_idx ON transactions(account_from);
CREATE INDEX transactions_account_to_idx ON transactions(account_to);
CREATE INDEX transactions_parent_id_idx ON transactions(parent_id);

-- advance sequences past explicit seed ids without rewinding existing ones
SELECT setval('users_id_seq', max(id)) FROM users
HAVING max(id) >= (SELECT last_value FROM users_id_seq);
SELECT setval('accounts_id_seq', max(id)) FROM accounts
HAVING max(id) >= (SELECT last_value FROM accounts_id_seq);
SELECT setval('transactions_id_seq', max(id)) FROM transactions
HAVING max(id) >= (SELECT last_value FROM transactions_id_seq);

COMMIT;
