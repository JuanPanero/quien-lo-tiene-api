import { DataTypes } from "sequelize";
import sequelize from "../db.js";

const Loan = sequelize.define('Loan', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    item_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
    },
    contact_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
    },
    loan_date: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW
    },
    due_date: {
        type: DataTypes.DATE,
        allowNull: false
    },
    returned_at: {
        type: DataTypes.DATE,
        allowNull: true
    },
    status: {
        type: DataTypes.ENUM('active', 'returned', 'overdue'),
        allowNull: false,
        defaultValue: 'active'
    },
    confirm_token: {
        type: DataTypes.STRING,
        allowNull: true,
        unique: true
    },
}, {
    tableName: 'loans',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
});

export default Loan;