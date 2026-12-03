import { Sequelize, DataTypes } from "sequelize";

export async function up( {context: queryInterface} ) {
    await queryInterface.addColumn('users', 'updated_at', {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
    });
}

export async function down( {context: queryInterface} ) {
    await queryInterface.removeColumn('users', 'updated_at');
}