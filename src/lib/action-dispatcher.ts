export type ActionType =
  | 'set_quantity'
  | 'select_color'
  | 'select_print_type'
  | 'upload_artwork'
  | 'add_to_cart'
  | 'reset';

export type ActionStatus = 'success' | 'error' | 'pending';

export interface ActionResult {
  action: ActionType;
  status: ActionStatus;
  timestamp: number;
  details?: string;
}

let lastActionResult: ActionResult | null = null;

export function dispatchAction(action: ActionType, status: ActionStatus, details?: string): ActionResult {
  const result: ActionResult = {
    action,
    status,
    timestamp: Date.now(),
    details,
  };

  lastActionResult = result;
  updateConfiguratorAttributes(result);

  return result;
}

export function getLastActionResult(): ActionResult | null {
  return lastActionResult;
}

function updateConfiguratorAttributes(result: ActionResult): void {
  const configuratorRoot = document.querySelector('[data-testid="configurator-root"]');
  if (configuratorRoot) {
    configuratorRoot.setAttribute('data-last-action', result.action);
    configuratorRoot.setAttribute('data-last-action-status', result.status);
    configuratorRoot.setAttribute('data-last-action-at', result.timestamp.toString());
  }
}

export function clearActionResult(): void {
  lastActionResult = null;
  const configuratorRoot = document.querySelector('[data-testid="configurator-root"]');
  if (configuratorRoot) {
    configuratorRoot.removeAttribute('data-last-action');
    configuratorRoot.removeAttribute('data-last-action-status');
    configuratorRoot.removeAttribute('data-last-action-at');
  }
}
