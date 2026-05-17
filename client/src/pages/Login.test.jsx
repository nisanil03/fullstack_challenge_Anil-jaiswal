import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import Login from './Login.jsx';

const mockNavigate = vi.fn();
const mockLoginFn = vi.fn();
const mockAuthLogin = vi.fn();

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

vi.mock('../services/api.js', () => ({
  authAPI: {
    login: (...args) => mockAuthLogin(...args),
  },
}));

vi.mock('../context/AuthContext.jsx', () => ({
  useAuth: () => ({ login: mockLoginFn }),
}));

vi.mock('react-hot-toast', () => ({
  default: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

describe('Login page', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('logs in with valid credentials', async () => {
    mockAuthLogin.mockResolvedValue({
      data: {
        token: 'fake-jwt',
        user: { id: '1', name: 'Test', email: 'user@test.com' },
      },
    });

    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <Login />
      </MemoryRouter>
    );

    await user.type(screen.getByLabelText(/email/i), 'user@test.com');
    await user.type(screen.getByLabelText(/password/i), 'password123');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => {
      expect(mockAuthLogin).toHaveBeenCalledWith({
        email: 'user@test.com',
        password: 'password123',
      });
    });

    expect(mockLoginFn).toHaveBeenCalledWith('fake-jwt', {
      id: '1',
      name: 'Test',
      email: 'user@test.com',
    });
    expect(mockNavigate).toHaveBeenCalledWith('/notes', { replace: true });
  });

  it('does not log in when API returns no token', async () => {
    mockAuthLogin.mockResolvedValue({
      data: { user: { email: 'user@test.com' } },
    });

    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <Login />
      </MemoryRouter>
    );

    await user.type(screen.getByLabelText(/email/i), 'user@test.com');
    await user.type(screen.getByLabelText(/password/i), 'password123');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => expect(mockAuthLogin).toHaveBeenCalled());
    expect(mockLoginFn).not.toHaveBeenCalled();
    expect(mockNavigate).not.toHaveBeenCalled();
  });

  it('prefills email when coming from signup', () => {
    render(
      <MemoryRouter initialEntries={[{ pathname: '/login', state: { email: 'new@test.com', fromSignup: true } }]}>
        <Login />
      </MemoryRouter>
    );

    expect(screen.getByLabelText(/email/i)).toHaveValue('new@test.com');
  });
});
