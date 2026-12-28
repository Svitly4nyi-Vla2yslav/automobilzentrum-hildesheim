import { useEffect } from 'react';

// Content is visible without JavaScript and when reduced motion is requested.
export function useScrollReveal(path: string, enabled: boolean) {
  useEffect(() => {
    const root = document.getElementById('main');
    if (!enabled || !root || !('IntersectionObserver' in window)) return;
    const elements = new Set<HTMLElement>();
    const observer = new IntersectionObserver(entries => {
      for (const { target, isIntersecting } of entries) {
        const element = target as HTMLElement;
        if (!isIntersecting || element.dataset.revealState !== 'pending') continue;
        element.dataset.revealState = 'entered';
        observer.unobserve(element);
      }
    }, { rootMargin: '0px 0px -7% 0px', threshold: 0 });

    function register(element: HTMLElement) {
      if (elements.has(element)) return;
      elements.add(element);
      const rect = element.getBoundingClientRect();
      const carousel = element.closest('.vehicle-carousel')?.getBoundingClientRect();
      const visibleHorizontally = !carousel || (rect.right > carousel.left && rect.left < carousel.right);
      // Do not hide initially visible content or content above the viewport.
      if ((rect.top < innerHeight * .93 && visibleHorizontally) || element.contains(document.activeElement)) {
        element.dataset.revealState = 'seen';
      } else {
        element.dataset.revealState = 'pending';
        observer.observe(element);
      }
    }
    function scan() {
      for (const element of elements) {
        if (!root!.contains(element)) {
          observer.unobserve(element);
          elements.delete(element);
        }
      }
      root!.querySelectorAll<HTMLElement>('[data-reveal]').forEach(register);
    }
    const mutations = new MutationObserver(scan);
    scan();
    mutations.observe(root, { childList: true, subtree: true });
    function revealFocused(event: FocusEvent) {
      let element = (event.target as HTMLElement)?.closest<HTMLElement>('[data-reveal]');
      while (element && root!.contains(element)) {
        element.dataset.revealState = 'seen';
        observer.unobserve(element);
        element = element.parentElement?.closest<HTMLElement>('[data-reveal]') ?? null;
      }
    }
    root.addEventListener('focusin', revealFocused);
    return () => {
      observer.disconnect();
      mutations.disconnect();
      root.removeEventListener('focusin', revealFocused);
      for (const element of elements) delete element.dataset.revealState;
    };
  }, [path, enabled]);
}
