"use client";

import {
  createContext,
  forwardRef,
  type ButtonHTMLAttributes,
  type FormHTMLAttributes,
  type ReactNode,
  useActionState,
  useCallback,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { useFormStatus } from "react-dom";
import { type AdminAction, type AdminActionState, initialAdminActionState } from "./action-state";
import { AdminFormStateContext } from "./form-fields";
import { AdminIcon, type AdminIconName } from "./icons";

type DirtyRegistry = {
  setDirty: (id: string, dirty: boolean) => void;
};

export const AdminDirtyContext = createContext<DirtyRegistry | null>(null);
const FormDirtyContext = createContext(false);
type AdminButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger" | undefined;
  icon?: AdminIconName | undefined;
};

export function ActionForm({
  action,
  children,
  className = "",
  trackDirty = false,
  showFeedback = true,
  onSuccess,
  ...formProps
}: {
  action: AdminAction;
  children: ReactNode;
  className?: string;
  trackDirty?: boolean;
  showFeedback?: boolean;
  onSuccess?: (state: AdminActionState) => void;
} & Omit<FormHTMLAttributes<HTMLFormElement>, "action" | "onSubmit">) {
  const formRef = useRef<HTMLFormElement>(null);
  const dirtyRegistry = useContext(AdminDirtyContext);
  const generatedId = useId();
  const [dirty, setLocalDirty] = useState(false);
  const clientAction = useCallback(
    async (previousState: AdminActionState, formData: FormData) => {
      const nextState = await action(previousState, formData);
      if (nextState.success) {
        setLocalDirty(false);
        dirtyRegistry?.setDirty(generatedId, false);
        onSuccess?.(nextState);
      }
      return nextState;
    },
    [action, dirtyRegistry, generatedId, onSuccess],
  );
  const [state, formAction] = useActionState(clientAction, initialAdminActionState);

  useEffect(() => {
    if (!trackDirty || !formRef.current) return;
    const form = formRef.current;
    const markDirty = () => {
      setLocalDirty(true);
      dirtyRegistry?.setDirty(generatedId, true);
    };
    form.addEventListener("input", markDirty);
    form.addEventListener("change", markDirty);
    return () => {
      form.removeEventListener("input", markDirty);
      form.removeEventListener("change", markDirty);
      dirtyRegistry?.setDirty(generatedId, false);
    };
  }, [dirtyRegistry, generatedId, trackDirty]);

  return (
    <AdminFormStateContext.Provider value={state}>
      <FormDirtyContext.Provider value={dirty}>
        <form
          {...formProps}
          ref={formRef}
          className={`admin-action-form ${className}`.trim()}
          action={formAction}
        >
          {children}
          {showFeedback ? <ActionFeedback state={state} /> : null}
        </form>
      </FormDirtyContext.Provider>
    </AdminFormStateContext.Provider>
  );
}

export const Button = forwardRef<HTMLButtonElement, AdminButtonProps>(function Button(
  { variant = "secondary", icon, className = "", children, ...props },
  ref,
) {
  return (
    <button
      {...props}
      ref={ref}
      className={`admin-button admin-button--${variant} ${className}`.trim()}
    >
      {icon ? <AdminIcon name={icon} /> : null}
      {children}
    </button>
  );
});

export function SubmitButton({
  pendingLabel = "Saving…",
  children,
  disabled,
  icon,
  ...props
}: Omit<AdminButtonProps, "type"> & {
  pendingLabel?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <Button
      {...props}
      type="submit"
      disabled={disabled || pending}
      icon={pending ? undefined : icon}
    >
      {pending ? <span className="admin-spinner" aria-hidden="true" /> : null}
      {pending ? pendingLabel : children}
    </Button>
  );
}

export function ActionFeedback({ state }: { state: AdminActionState }) {
  if (state.success && state.message) {
    return (
      <p className="admin-action-feedback admin-action-feedback--success" role="status">
        <AdminIcon name="check" />
        {state.message}
      </p>
    );
  }
  if (!state.success && state.formError) {
    return (
      <p className="admin-action-feedback admin-action-feedback--error" role="alert">
        <AdminIcon name="warning" />
        {state.formError}
      </p>
    );
  }
  return null;
}

export function StickySaveBar({ label = "Save changes" }: { label?: string }) {
  const { pending } = useFormStatus();
  const state = useContext(AdminFormStateContext);
  const dirty = useContext(FormDirtyContext);
  let status = "All changes saved";
  if (pending) status = "Saving changes…";
  else if (dirty) status = "Unsaved changes";
  else if (state?.success) status = "Saved";
  else if (state?.success === false) status = "Changes need attention";

  return (
    <div className="admin-save-bar">
      <span className={pending ? "is-pending" : state?.success ? "is-saved" : ""}>
        <i aria-hidden="true" />
        {status}
      </span>
      <SubmitButton variant="primary" icon="check" pendingLabel="Saving…">
        {label}
      </SubmitButton>
    </div>
  );
}
