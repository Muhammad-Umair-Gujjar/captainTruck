import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Alert, Button, Card, Field, PageHeader } from '@/components/ui';
import { useAuthed } from '@/hooks/useAuthed';
import { ApiError } from '@/lib/api';
import { createDriver } from '@/lib/users-api';

export function CreateDriverPage() {
  const { withToken } = useAuthed();
  const navigate = useNavigate();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [licenseNumber, setLicenseNumber] = useState('');
  const [vehiclePlate, setVehiclePlate] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setPending(true);
    try {
      const result = await withToken((token) =>
        createDriver(token, {
          fullName: fullName.trim(),
          email: email.trim(),
          password,
          phone: phone.trim() || undefined,
          licenseNumber: licenseNumber.trim() || undefined,
          vehiclePlate: vehiclePlate.trim() || undefined,
        }),
      );
      navigate(`/users/${result.user.id}`, { replace: true });
    } catch (err: unknown) {
      if (err instanceof ApiError) setError(`${err.code}: ${err.message}`);
      else if (err instanceof Error) setError(err.message);
      else setError('Could not create driver');
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="mx-auto max-w-lg">
      <Link
        to="/users"
        className="text-sm font-semibold text-orange-deep hover:underline"
      >
        ← Users
      </Link>

      <PageHeader
        className="mt-3"
        eyebrow="Accounts"
        title="Create driver"
        description="Drivers cannot self-register — admin creates the account."
      />

      <Card className="mt-6">
        <form onSubmit={onSubmit} className="flex flex-col gap-3">
          <Field
            label="Full name"
            required
            minLength={2}
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
          />
          <Field
            label="Email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <Field
            label="Password (min 8)"
            type="password"
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <Field
            label="Phone (optional)"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+92300…"
          />
          <Field
            label="License # (optional)"
            value={licenseNumber}
            onChange={(e) => setLicenseNumber(e.target.value)}
          />
          <Field
            label="Vehicle plate (optional)"
            value={vehiclePlate}
            onChange={(e) => setVehiclePlate(e.target.value)}
          />
          {error ? <Alert tone="danger">{error}</Alert> : null}
          <Button
            type="submit"
            className="mt-2"
            loading={pending}
            loadingLabel="Creating…"
          >
            Create driver
          </Button>
        </form>
      </Card>
    </div>
  );
}
