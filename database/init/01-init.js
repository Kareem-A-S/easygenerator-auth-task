// Runs once, on first start with an empty data volume, as the root user.
// Creates a least-privilege app user and the users collection + unique index.
const dbName = process.env.MONGO_INITDB_DATABASE || 'easygenerator';
const appUser = process.env.MONGO_APP_USERNAME;
const appPassword = process.env.MONGO_APP_PASSWORD;

if (!appUser || !appPassword) {
  throw new Error('MONGO_APP_USERNAME and MONGO_APP_PASSWORD are required');
}

db = db.getSiblingDB(dbName);

db.createUser({
  user: appUser,
  pwd: appPassword,
  roles: [{ role: 'readWrite', db: dbName }],
});

db.createCollection('users');
db.users.createIndex({ email: 1 }, { unique: true });
