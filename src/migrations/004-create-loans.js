import { DataTypes } from "sequelize";

export async function up( {context: queryInterface} ) {
    await queryInterface.createTable('loans', {
        id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true
        },
        item_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
            references: {
                model: 'items',
                key: 'id'
            },
            onUpdate: 'CASCADE',
            onDelete: 'RESTRICT'
        },
        contact_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
            references: {
                model: 'contacts',
                key: 'id'
            },
            onUpdate: 'CASCADE',
            onDelete: 'RESTRICT'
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
                created_at: {
            type: DataTypes.DATE,
            allowNull: false,
            defaultValue: DataTypes.NOW
        },
        updated_at: {
            type: DataTypes.DATE,
            allowNull: false,
            defaultValue: DataTypes.NOW
        }
    });
}

export async function down( {context: queryInterface} ){
    await queryInterface.dropTable('loans');
    await queryInterface.sequelize.query('DROP TYPE IF EXISTS "enum_loans_status";');
}

