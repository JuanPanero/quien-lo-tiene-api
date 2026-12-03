import User from "./User.js";
import Contact from "./Contact.js";
import Item from "./Item.js";
import Loan from "./Loan.js";

User.hasMany(Contact, { foreignKey: 'user_id', as: 'contacts'});
Contact.belongsTo(User, { foreignKey: 'user_id', as: 'user'});

User.hasMany(Item, { foreignKey: 'user_id', as: 'items'});
Item.belongsTo(User, { foreignKey: 'user_id', as: 'user'});

Item.hasMany(Loan, { foreignKey: 'item_id', as: 'loans'});
Loan.belongsTo(Item, { foreignKey: 'item_id', as: 'item'});

Contact.hasMany(Loan, { foreignKey: 'contact_id', as: 'loans'});
Loan.belongsTo(Contact, { foreignKey: 'contact_id', as: 'contact'});

export {User, Contact, Item, Loan};


