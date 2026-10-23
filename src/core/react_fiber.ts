/**
 * React Fiber component tree inspection utility.
 * Traverses React Fiber internals attached to DOM nodes to extract component hierarchies.
 */

interface FiberNode {
  type?: any;
  tag?: number;
  return?: FiberNode | null;
  memoizedProps?: any;
  _debugOwner?: FiberNode;
  _debugSource?: {
    fileName: string;
    lineNumber: number;
  };
}

/**
 * Resolves a human-readable component name from a React Fiber node.
 */
function getFiberComponentName(fiber: FiberNode): string | null {
  if (!fiber || !fiber.type) return null;

  const type = fiber.type;

  // Function or class component
  if (typeof type === 'function') {
    return type.displayName || type.name || null;
  }

  // React.memo or React.forwardRef
  if (typeof type === 'object') {
    if (type.$$typeof && typeof type.$$typeof === 'symbol') {
      const symString = type.$$typeof.toString();
      if (symString.includes('react.memo')) {
        const innerType = type.type;
        return (
          type.displayName ||
          (typeof innerType === 'function' ? innerType.displayName || innerType.name : null) ||
          'Memo'
        );
      }
      if (symString.includes('react.forward_ref')) {
        return (
          type.displayName ||
          (typeof type.render === 'function' ? type.render.displayName || type.render.name : null) ||
          'ForwardRef'
        );
      }
    }
    if (type.displayName) return type.displayName;
  }

  return null;
}

/**
 * Extracts the React component hierarchy for a given DOM node.
 * Returns an array from outermost parent to immediate component, e.g. ['App', 'Dashboard', 'Button'].
 */
export function extractReactComponentHierarchy(element: Element | null): string[] {
  if (!element || typeof element !== 'object') return [];

  // Look for React internal Fiber instance key on DOM element
  const keys = Object.keys(element);
  const fiberKey = keys.find(
    (key) => key.startsWith('__reactFiber$') || key.startsWith('__reactInternalInstance$')
  );

  if (!fiberKey) return [];

  let fiber: FiberNode | null = (element as any)[fiberKey];
  const components: string[] = [];
  const seen = new Set<string>();

  while (fiber) {
    const name = getFiberComponentName(fiber);
    if (name && !seen.has(name)) {
      // Filter out internal React provider and context wrappers
      if (
        !name.startsWith('_') &&
        name !== 'Provider' &&
        name !== 'Consumer' &&
        name !== 'Fragment'
      ) {
        components.unshift(name);
        seen.add(name);
      }
    }
    fiber = fiber.return || null;
  }

  return components;
}
