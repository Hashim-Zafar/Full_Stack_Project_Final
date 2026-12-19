import { validate } from 'class-validator';
import { RegisterDto } from '../../auth/dto/register.dto';
import { UserRole } from '../enums';

describe('registration contract', () => {
  it('rejects public administrator registration', async () => {
    const dto = Object.assign(new RegisterDto(), {
      email: 'demo@example.test',
      password: 'demo-password',
      name: 'Demo',
      role: UserRole.ADMIN,
    });
    expect((await validate(dto)).some((error) => error.property === 'role')).toBe(true);
  });

  it('allows provider registration', async () => {
    const dto = Object.assign(new RegisterDto(), {
      email: 'demo@example.test',
      password: 'demo-password',
      name: 'Demo',
      role: UserRole.PROVIDER,
    });
    expect(await validate(dto)).toHaveLength(0);
  });
});
