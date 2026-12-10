import { Router } from "express";
import {
    listLoans,
    getLoanById,
    createLoan,
    returnLoan,
} from "../controllers/loan.controller.js";
import { requireAuth } from "../middlewares/auth.middleware.js";
import { validate } from "../middlewares/validate.middleware.js";
import {
    loanIdParamsSchema,
    listLoansQuerySchema,
    createLoanSchema,
} from "../schemas/loan.schema.js";

const router = Router();

router.use(requireAuth)

router.get('/', validate({ query: listLoansQuerySchema }), listLoans);
router.get('/:id', validate( { params: loanIdParamsSchema }), getLoanById);
router.post('/', validate({ body: createLoanSchema }), createLoan);
router.patch('/:id/return', validate({ params: loanIdParamsSchema }), returnLoan);

export default router;