"use client";

import { type RefObject, useActionState, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { type AdminAction, initialAdminActionState } from "./action-state";
import { ActionFeedback, Button, SubmitButton } from "./action-form";
import { AdminFormStateContext } from "./form-fields";
import { AdminIcon } from "./icons";

export function ConfirmDialog({
  action,
  hiddenFields,
  title,
  description,
  triggerLabel = "Delete",
  confirmLabel = "Delete",
  requiredText,
  requiredTextLabel,
  triggerVariant = "danger",
  triggerIcon = true,
}: {
  action: AdminAction;
  hiddenFields: Record<string, string>;
  title: string;
  description: string;
  triggerLabel?: string;
  confirmLabel?: string;
  requiredText?: string | undefined;
  requiredTextLabel?: string | undefined;
  triggerVariant?: "secondary" | "ghost" | "danger";
  triggerIcon?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [generation, setGeneration] = useState(0);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open, generation]);

  function close() {
    setOpen(false);
    setGeneration((value) => value + 1);
    window.setTimeout(() => triggerRef.current?.focus(), 0);
  }

  return (
    <>
      <Button
        ref={triggerRef}
        type="button"
        variant={triggerVariant}
        icon={triggerIcon ? "trash" : undefined}
        onClick={() => setOpen(true)}
      >
        {triggerLabel}
      </Button>
      {open
        ? createPortal(
            <DialogBody
              key={generation}
              dialogRef={dialogRef}
              action={action}
              hiddenFields={hiddenFields}
              title={title}
              description={description}
              confirmLabel={confirmLabel}
              requiredText={requiredText}
              requiredTextLabel={requiredTextLabel}
              onClose={close}
            />,
            document.querySelector(".admin-root") ?? document.body,
          )
        : null}
    </>
  );
}

function DialogBody({
  dialogRef,
  action,
  hiddenFields,
  title,
  description,
  confirmLabel,
  requiredText,
  requiredTextLabel,
  onClose,
}: {
  dialogRef: RefObject<HTMLDialogElement | null>;
  action: AdminAction;
  hiddenFields: Record<string, string>;
  title: string;
  description: string;
  confirmLabel: string;
  requiredText?: string | undefined;
  requiredTextLabel?: string | undefined;
  onClose: () => void;
}) {
  const [state, formAction] = useActionState(action, initialAdminActionState);
  const [confirmation, setConfirmation] = useState("");
  const titleId = useId();
  const descriptionId = useId();
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    window.setTimeout(() => (requiredText ? inputRef.current?.focus() : undefined), 0);
  }, [requiredText]);

  useEffect(() => {
    if (state.success) onClose();
  }, [onClose, state.success]);

  const confirmed = !requiredText || confirmation === requiredText;
  return (
    <dialog
      ref={dialogRef}
      className="admin-dialog"
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <AdminFormStateContext.Provider value={state}>
        <form action={formAction} className="admin-dialog-panel">
          {Object.entries(hiddenFields).map(([name, value]) => (
            <input type="hidden" name={name} value={value} key={name} />
          ))}
          <header>
            <span className="admin-dialog-icon">
              <AdminIcon name="warning" />
            </span>
            <div>
              <h2 id={titleId}>{title}</h2>
              <p id={descriptionId}>{description}</p>
            </div>
            <Button
              type="button"
              variant="ghost"
              icon="close"
              aria-label="Close dialog"
              onClick={onClose}
            />
          </header>
          {requiredText ? (
            <div className="admin-confirm-input">
              <label htmlFor={`${titleId}-confirmation`}>
                {requiredTextLabel ?? "Type the value below to confirm"}
              </label>
              <code>{requiredText}</code>
              <input
                ref={inputRef}
                id={`${titleId}-confirmation`}
                name="confirmation"
                value={confirmation}
                onChange={(event) => setConfirmation(event.target.value)}
                autoComplete="off"
                aria-invalid={Boolean(state.fieldErrors.confirmation?.length)}
              />
              {state.fieldErrors.confirmation?.map((message) => (
                <p className="admin-inline-error" key={message}>
                  {message}
                </p>
              ))}
            </div>
          ) : null}
          <ActionFeedback state={state} />
          <footer>
            <Button type="button" variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <SubmitButton
              variant="danger"
              disabled={!confirmed}
              pendingLabel="Deleting…"
              icon="trash"
            >
              {confirmLabel}
            </SubmitButton>
          </footer>
        </form>
      </AdminFormStateContext.Provider>
    </dialog>
  );
}
