// Runs once on first container start (empty data volume).
db = db.getSiblingDB('easygenerator');
db.createCollection('users');
db.users.createIndex({ email: 1 }, { unique: true });
