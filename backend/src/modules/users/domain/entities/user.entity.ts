export class User {
  constructor(
    public readonly id: string,
    public readonly email: string,
    public readonly name: string,
    public readonly passwordHash: string,
    public readonly createdAt: Date = new Date(),
  ) {}

  static create(props: {
    id: string;
    email: string;
    name: string;
    passwordHash: string;
    createdAt?: Date;
  }): User {
    return new User(
      props.id,
      props.email.toLowerCase().trim(),
      props.name.trim(),
      props.passwordHash,
      props.createdAt ?? new Date(),
    );
  }

  toPublic() {
    return {
      id: this.id,
      email: this.email,
      name: this.name,
      createdAt: this.createdAt,
    };
  }
}
