import { describe, it, expect } from 'vitest';
import { extractReactComponentHierarchy } from '../src/core/react_fiber';

describe('React Fiber Inspector', () => {
  it('extracts component hierarchy from simulated React Fiber tree', () => {
    const div = document.createElement('div');

    // Simulate React Fiber structure
    const leafFiber = {
      type: function CheckoutButton() {},
      return: {
        type: function PaymentForm() {},
        return: {
          type: function CheckoutModal() {},
          return: {
            type: 'div', // Host tag (should be filtered out)
            return: null,
          },
        },
      },
    };

    (div as any)['__reactFiber$12345'] = leafFiber;

    const hierarchy = extractReactComponentHierarchy(div);
    expect(hierarchy).toEqual(['CheckoutModal', 'PaymentForm', 'CheckoutButton']);
  });

  it('handles React.memo and forwardRef wrapper components', () => {
    const btn = document.createElement('button');

    const memoFiber = {
      type: {
        $$typeof: Symbol.for('react.memo'),
        type: function CustomTable() {},
      },
      return: null,
    };

    (btn as any)['__reactInternalInstance$test'] = memoFiber;

    const hierarchy = extractReactComponentHierarchy(btn);
    expect(hierarchy).toEqual(['CustomTable']);
  });

  it('returns empty array when element is not a React root or has no fiber keys', () => {
    const span = document.createElement('span');
    expect(extractReactComponentHierarchy(span)).toEqual([]);
    expect(extractReactComponentHierarchy(null)).toEqual([]);
  });
});
