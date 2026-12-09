CREATE UNIQUE INDEX IF NOT EXISTS referral_one_active_per_program
ON referral (beneficiary_id, target_program_id)
WHERE lower(trim(status)) IN ('pending', 'contacted', 'accepted');
