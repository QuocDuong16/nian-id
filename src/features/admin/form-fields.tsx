"use client";

import {
  createContext,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
  useContext,
  useId,
} from "react";
import { useFormStatus } from "react-dom";
import type { AdminActionState } from "./action-state";
import { AdminIcon } from "./icons";

export const AdminFormStateContext = createContext<AdminActionState | null>(null);

type SharedFieldProps = {
  name: string;
  label: string;
  description?: string | undefined;
  error?: string | string[] | undefined;
  required?: boolean | undefined;
  pending?: boolean | undefined;
  wide?: boolean | undefined;
};

function useFieldState(name: string, error?: string | string[]) {
  const formState = useContext(AdminFormStateContext);
  if (error) return Array.isArray(error) ? error : [error];
  return formState?.fieldErrors[name] ?? [];
}

function FieldShell({
  id,
  label,
  required,
  description,
  errors,
  wide,
  children,
}: {
  id: string;
  label: string;
  required: boolean;
  description?: string | undefined;
  errors: string[];
  wide?: boolean | undefined;
  children: ReactNode;
}) {
  return (
    <div className={`admin-field${wide ? " admin-field--wide" : ""}`}>
      <label htmlFor={id} className="admin-field-label">
        {label}
        {required ? (
          <span className="admin-required" aria-label="required">
            *
          </span>
        ) : null}
      </label>
      {children}
      {description ? (
        <FieldDescription id={`${id}-description`}>{description}</FieldDescription>
      ) : null}
      {errors.length ? <FieldError id={`${id}-error`} errors={errors} /> : null}
    </div>
  );
}

function describedBy(id: string, description: string | undefined, errors: string[]) {
  return (
    [description ? `${id}-description` : null, errors.length ? `${id}-error` : null]
      .filter(Boolean)
      .join(" ") || undefined
  );
}

export function TextField({
  name,
  label,
  description,
  error,
  required = true,
  pending = false,
  wide,
  disabled,
  id: suppliedId,
  type = "text",
  ...inputProps
}: SharedFieldProps & Omit<InputHTMLAttributes<HTMLInputElement>, "name" | "required">) {
  const generatedId = useId();
  const id = suppliedId ?? `admin-field-${generatedId}`;
  const errors = useFieldState(name, error);
  const status = useFormStatus();
  const isDisabled = disabled || pending || status.pending;
  return (
    <FieldShell
      id={id}
      label={label}
      required={required}
      description={description}
      errors={errors}
      wide={wide}
    >
      <input
        {...inputProps}
        id={id}
        name={name}
        type={type}
        required={required}
        disabled={isDisabled}
        aria-invalid={errors.length > 0}
        aria-describedby={describedBy(id, description, errors)}
      />
    </FieldShell>
  );
}

export function NumberField({
  name,
  label,
  description,
  error,
  required = true,
  pending = false,
  wide,
  disabled,
  id: suppliedId,
  ...inputProps
}: SharedFieldProps & Omit<InputHTMLAttributes<HTMLInputElement>, "name" | "required" | "type">) {
  const generatedId = useId();
  const id = suppliedId ?? `admin-number-${generatedId}`;
  const errors = useFieldState(name, error);
  const status = useFormStatus();
  const isDisabled = disabled || pending || status.pending;
  return (
    <FieldShell
      id={id}
      label={label}
      required={required}
      description={description}
      errors={errors}
      wide={wide}
    >
      <input
        {...inputProps}
        id={id}
        name={name}
        type="number"
        inputMode="numeric"
        required={required}
        disabled={isDisabled}
        aria-invalid={errors.length > 0}
        aria-describedby={describedBy(id, description, errors)}
      />
    </FieldShell>
  );
}

export function TextAreaField({
  name,
  label,
  description,
  error,
  required = true,
  pending = false,
  wide = true,
  disabled,
  id: suppliedId,
  ...textareaProps
}: SharedFieldProps & Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "name" | "required">) {
  const generatedId = useId();
  const id = suppliedId ?? `admin-textarea-${generatedId}`;
  const errors = useFieldState(name, error);
  const status = useFormStatus();
  const isDisabled = disabled || pending || status.pending;
  return (
    <FieldShell
      id={id}
      label={label}
      required={required}
      description={description}
      errors={errors}
      wide={wide}
    >
      <textarea
        {...textareaProps}
        id={id}
        name={name}
        required={required}
        disabled={isDisabled}
        aria-invalid={errors.length > 0}
        aria-describedby={describedBy(id, description, errors)}
      />
    </FieldShell>
  );
}

export function SelectField({
  name,
  label,
  description,
  error,
  required = true,
  pending = false,
  wide,
  disabled,
  id: suppliedId,
  children,
  ...selectProps
}: SharedFieldProps & Omit<SelectHTMLAttributes<HTMLSelectElement>, "name" | "required">) {
  const generatedId = useId();
  const id = suppliedId ?? `admin-select-${generatedId}`;
  const errors = useFieldState(name, error);
  const status = useFormStatus();
  const isDisabled = disabled || pending || status.pending;
  return (
    <FieldShell
      id={id}
      label={label}
      required={required}
      description={description}
      errors={errors}
      wide={wide}
    >
      <span className="admin-select-wrap">
        <select
          {...selectProps}
          id={id}
          name={name}
          required={required}
          disabled={isDisabled}
          aria-invalid={errors.length > 0}
          aria-describedby={describedBy(id, description, errors)}
        >
          {children}
        </select>
        <span aria-hidden="true" className="admin-select-chevron">
          <AdminIcon name="chevron" />
        </span>
      </span>
    </FieldShell>
  );
}

export function CheckboxField({
  name,
  label,
  description,
  error,
  pending = false,
  disabled,
  id: suppliedId,
  value,
  defaultChecked,
}: SharedFieldProps &
  Pick<InputHTMLAttributes<HTMLInputElement>, "disabled" | "id" | "value" | "defaultChecked">) {
  const generatedId = useId();
  const id = suppliedId ?? `admin-checkbox-${generatedId}`;
  const errors = useFieldState(name, error);
  const status = useFormStatus();
  const isDisabled = disabled || pending || status.pending;
  return (
    <div className="admin-checkbox-field">
      <label htmlFor={id}>
        <input
          id={id}
          name={name}
          type="checkbox"
          value={value}
          defaultChecked={defaultChecked}
          disabled={isDisabled}
          aria-invalid={errors.length > 0}
          aria-describedby={describedBy(id, description, errors)}
        />
        <span className="admin-checkbox-control" aria-hidden="true" />
        <span className="admin-checkbox-copy">
          <strong>{label}</strong>
          {description ? <small id={`${id}-description`}>{description}</small> : null}
        </span>
      </label>
      {errors.length ? <FieldError id={`${id}-error`} errors={errors} /> : null}
    </div>
  );
}

export function FieldDescription({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <p className="admin-field-description" id={id}>
      {children}
    </p>
  );
}

export function FieldError({ id, errors }: { id?: string; errors: string[] }) {
  return (
    <ul className="admin-field-error" id={id} role="alert">
      {errors.map((message, index) => (
        <li key={`${message}-${index}`}>{message}</li>
      ))}
    </ul>
  );
}
