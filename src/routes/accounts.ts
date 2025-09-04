import express from 'express';
import {
  getAccounts,
  createAccount,
  getAccount,
  updateAccount,
  deleteAccount,
  getAccountTransactions,
  getAccountBalanceHistory
} from '../controllers/accountController';
import {
  authenticate,
  validate
} from '../middleware';
import {
  accountValidation,
  idValidation,
  paginationValidation,
  dateRangeValidation
} from '../utils/validators';

const router = express.Router();

// Apply authentication middleware to all routes
router.use(authenticate);

// Account routes
router.get('/', getAccounts);
router.post('/', validate(accountValidation), createAccount);
router.get('/:id', validate(idValidation), getAccount);
router.put('/:id', validate([...idValidation, ...accountValidation]), updateAccount);
router.delete('/:id', validate(idValidation), deleteAccount);

// Account transactions and balance history
router.get('/:id/transactions', 
  validate([...idValidation, ...paginationValidation, ...dateRangeValidation]), 
  getAccountTransactions
);
router.get('/:id/balance-history', 
  validate(idValidation), 
  getAccountBalanceHistory
);

export default router;