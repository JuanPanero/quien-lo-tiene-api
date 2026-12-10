import * as loanService from "../services/loan.service.js";

export async function listLoans(req, res) {
    const loans = await loanService.listLoans(req.user.id, req.validated.query);
    return res.status(200).json(loans);
}

export async function getLoanById(req, res) {
    const loan = await loanService.getLoanById(req.user.id, req.validated.params.id);
    return res.status(200).json(loan);
}

export async function createLoan(req, res) {
    const loan = await loanService.createLoan(req.user.id, req.validated.body);
    return res.status(201).json(loan);
}

export async function returnLoan(req, res) {
    const loan = await loanService.returnLoan(
        req.user.id,
        req.validated.params.id,
    );
    return res.status(200).json(loan);
}

