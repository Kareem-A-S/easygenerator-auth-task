import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type UserDocument = HydratedDocument<UserModel>;

@Schema({
  collection: 'users',
  timestamps: { createdAt: true, updatedAt: false },
})
export class UserModel {
  @Prop({ required: true, unique: true, lowercase: true, trim: true })
  email!: string;

  @Prop({ required: true, trim: true, minlength: 3 })
  name!: string;

  @Prop({ required: true })
  passwordHash!: string;

  createdAt!: Date;
}

export const UserSchema = SchemaFactory.createForClass(UserModel);
