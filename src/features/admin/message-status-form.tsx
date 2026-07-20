"use client";

import { useActionState, useCallback, useState } from "react";
import { type AdminAction, initialAdminActionState } from "./action-state";
import { ActionFeedback, SubmitButton } from "./action-form";
import { AdminFormStateContext } from "./form-fields";
import { StatusBadge } from "./ui";

const statuses = ["new", "read", "replied", "archived", "spam"] as const;
type MessageStatus = (typeof statuses)[number];

export function MessageStatusForm({
  id,
  status,
  action,
}: {
  id: string;
  status: MessageStatus;
  action: AdminAction;
}) {
  return <MessageStatusControls key={`${id}:${status}`} id={id} status={status} action={action} />;
}

function MessageStatusControls({
  id,
  status,
  action,
}: {
  id: string;
  status: MessageStatus;
  action: AdminAction;
}) {
  const [optimisticStatus, setOptimisticStatus] = useState(status);
  const clientAction = useCallback(
    async (previousState: typeof initialAdminActionState, formData: FormData) => {
      const nextState = await action(previousState, formData);
      if (!nextState.success) setOptimisticStatus(status);
      return nextState;
    },
    [action, status],
  );
  const [state, formAction] = useActionState(clientAction, initialAdminActionState);

  return (
    <AdminFormStateContext.Provider value={state}>
      <form className="admin-message-status-form" action={formAction}>
        <input type="hidden" name="id" value={id} />
        <StatusBadge status={optimisticStatus} />
        <label>
          <span className="admin-sr-only">Message status</span>
          <select
            name="status"
            value={optimisticStatus}
            onChange={(event) => setOptimisticStatus(event.target.value as MessageStatus)}
          >
            {statuses.map((value) => (
              <option value={value} key={value}>
                {value === "new" ? "Unread" : value[0]?.toUpperCase() + value.slice(1)}
              </option>
            ))}
          </select>
        </label>
        <SubmitButton variant="secondary" pendingLabel="Updating…">
          Update
        </SubmitButton>
        <ActionFeedback state={state} />
      </form>
    </AdminFormStateContext.Provider>
  );
}
