import { Op } from "sequelize";
import { Loan, Item, Contact } from "../models/index.js";
import { AppError } from "../utils/AppError.js";

const loanIncludes = (userId) => [
    {
        model: Item,
        as: 'item',
        where: { user_id: userId },
        attributes: ['id', 'name', 'category'],
    },
    {
        model: Contact,
        as: 'contact',
        attributes: ['id', 'name', 'email', 'phone'],
    },
];

export function serializeLoan(loan){
    const data = {
        id: loan.id,
        item_id: loan.item_id,
        contact_id: loan.contact_id,
        loan_date: loan.loan_date,
        due_date: loan.due_date,
        returned_at: loan.returned_at,
        status: loan.status,
        created_at: loan.created_at,
        updated_at: loan.updated_at,
    }

    if(loan.item) {
        data.item = {
            id: loan.item.id,
            name: loan.item.name,
            category: loan.item.category
        }
    }

    if (loan.contact) {
        data.contact = {
            id: loan.contact.id,
            name: loan.contact.name,
            email: loan.contact.email,
            phone: loan.contact.phone,
        };
    }

    return data;
}

export async function listLoans(userId, { status } = {}) {
    const where = {};

    if (status) {
        where.status = status;
    }

    const loans = await Loan.findAll({
        where,
        include: loanIncludes(userId),
        order: [['due_date', 'ASC'], ['id', 'ASC']],
    });

    return loans.map(serializeLoan);
}

export async function getLoanById(userId, loanId) {
    const loan = await Loan.findOne({
        where: { id: loanId }, include: loanIncludes(userId)
    });

    if(!loan) {
        throw AppError.notFound('Loan no encontrado', 'LOAN_NOT_FOUND');
    }

    return serializeLoan(loan);    
}


export async function createLoan(userId, { item_id, contact_id , due_date, loan_date}) {
    const item = await Item.findOne({ where: { id: item_id, user_id: userId } });
    if(!item) throw AppError.notFound('Item no encontrado', 'ITEM_NOT_FOUND');

    const contact = await Contact.findOne({ where: { id: contact_id, user_id: userId } });
    if(!contact) throw AppError.notFound('Contacto no encontrado', 'CONTACT_NOT_FOUND');

    const activeLoan= await Loan.findOne({ where: {item_id, status: { [Op.in]: ['active', 'overdue'] },} })
    if (activeLoan) throw AppError.conflict('El ítem ya tiene un préstamo activo', 'ITEM_ALREADY_LOANED');
    
    const loan = await Loan.create({
        item_id, 
        contact_id, 
        due_date, 
        ...(loan_date ? { loan_date } : {})
    })
    loan.item = item;
    loan.contact = contact;

    return serializeLoan(loan)
}

export async function returnLoan(userId, loanId) {
    const loan = await Loan.findOne({ where: { id: loanId }, include: loanIncludes(userId) });

    if(!loan) throw AppError.notFound('Préstamo no encontrado', 'LOAN_NOT_FOUND');
    if(loan.status === 'returned') throw AppError.conflict('El préstamo ya fue devuelto', 'LOAN_ALREADY_RETURNED')
    
    await loan.update({ status: 'returned', returned_at: new Date() })

    return serializeLoan(loan);
}