import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Upload } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Input, Select, Textarea } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/ui/Toast';
import { getErrorMessage } from '@/lib/errors';
import {
  getDefaultMemberValues,
  memberFormSchema,
  validatePhotoFile,
  type MemberFormValues,
} from '../schemas';
import { useSaveMember, type MemberViewRow } from '../hooks/useMembers';

interface MemberFormModalProps {
  open: boolean;
  onClose: () => void;
  member?: MemberViewRow | null;
  onSaved?: (memberId: string) => void;
}

export function MemberFormModal({ open, onClose, member, onSaved }: MemberFormModalProps) {
  const { toast } = useToast();
  const saveMember = useSaveMember();
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);

  const form = useForm<MemberFormValues>({
    resolver: zodResolver(memberFormSchema),
    defaultValues: getDefaultMemberValues(),
  });

  useEffect(() => {
    if (!open) return;
    setPhotoFile(null);
    setPhotoError(null);
    if (member) {
      form.reset({
        full_name: member.full_name,
        phone: member.phone,
        email: member.email ?? '',
        gender: member.gender ?? '',
        date_of_birth: member.date_of_birth ?? '',
        address: member.address ?? '',
        emergency_contact: member.emergency_contact ?? '',
        joined_on: member.joined_on,
      });
    } else {
      form.reset(getDefaultMemberValues());
    }
  }, [open, member, form]);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    if (!file) {
      setPhotoFile(null);
      setPhotoError(null);
      return;
    }
    const validationError = validatePhotoFile(file);
    if (validationError) {
      setPhotoError(validationError);
      setPhotoFile(null);
      event.target.value = '';
      return;
    }
    setPhotoError(null);
    setPhotoFile(file);
  };

  const onSubmit = async (values: MemberFormValues) => {
    try {
      const savedId = await saveMember.mutateAsync({
        memberId: member?.id,
        values,
        photoFile,
        existingPhotoPath: member?.photo_path,
      });
      toast({
        variant: 'success',
        title: member ? 'Member updated' : 'Member added',
        description: `${values.full_name} has been saved.`,
      });
      onClose();
      if (savedId && onSaved) {
        onSaved(savedId);
      }
    } catch (err) {
      toast({
        variant: 'error',
        title: 'Could not save member',
        description: getErrorMessage(err),
      });
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={member ? `Edit ${member.full_name}` : 'Add New Member'}
      description={member ? `Member code: ${member.member_code}` : 'Member code is assigned automatically.'}
      maxWidthClass="max-w-xl"
    >
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Full name *"
            placeholder="e.g. Aarav Sharma"
            error={form.formState.errors.full_name?.message}
            {...form.register('full_name')}
          />
          <Input
            label="Phone (10 digits) *"
            type="tel"
            maxLength={10}
            placeholder="9876543210"
            error={form.formState.errors.phone?.message}
            {...form.register('phone')}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Email"
            type="email"
            placeholder="member@example.in"
            error={form.formState.errors.email?.message}
            {...form.register('email')}
          />
          <Select
            label="Gender"
            error={form.formState.errors.gender?.message}
            {...form.register('gender')}
          >
            <option value="">Select gender</option>
            <option value="male">Male</option>
            <option value="female">Female</option>
            <option value="other">Other</option>
          </Select>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Date of birth"
            type="date"
            error={form.formState.errors.date_of_birth?.message}
            {...form.register('date_of_birth')}
          />
          <Input
            label="Joined on *"
            type="date"
            error={form.formState.errors.joined_on?.message}
            {...form.register('joined_on')}
          />
        </div>

        <Input
          label="Emergency contact"
          placeholder="Name & 10-digit phone"
          error={form.formState.errors.emergency_contact?.message}
          {...form.register('emergency_contact')}
        />

        <Textarea
          label="Address"
          rows={2}
          placeholder="Street, area, city"
          error={form.formState.errors.address?.message}
          {...form.register('address')}
        />

        <div className="space-y-1.5">
          <label
            htmlFor="member-photo-input"
            className="block text-xs font-medium text-[var(--text-secondary)]"
          >
            Member photo (optional, max 2 MB)
          </label>
          <label
            htmlFor="member-photo-input"
            className="flex cursor-pointer items-center justify-between gap-3 rounded-md border border-dashed border-[var(--border-strong)] bg-[var(--bg-subtle)] px-3 py-2.5 text-xs transition-colors hover:border-[var(--text-primary)]"
          >
            <span className="truncate text-[var(--text-secondary)]">
              {photoFile
                ? photoFile.name
                : member?.photo_path
                  ? 'Replace current photo (JPG, PNG, WebP, GIF)'
                  : 'Choose image file (JPG, PNG, WebP, GIF)'}
            </span>
            <Upload className="h-4 w-4 shrink-0 text-[var(--text-muted)]" aria-hidden="true" />
          </label>
          <input
            id="member-photo-input"
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            onChange={handleFileChange}
            className="sr-only"
          />
          {photoError && (
            <p role="alert" className="text-xs font-medium text-[#B42318] dark:text-[#FDA29B]">
              {photoError}
            </p>
          )}
        </div>

        <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
          <Button variant="outline" onClick={onClose} disabled={saveMember.isPending}>
            Cancel
          </Button>
          <Button type="submit" loading={saveMember.isPending}>
            {member ? 'Save changes' : 'Create member'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
