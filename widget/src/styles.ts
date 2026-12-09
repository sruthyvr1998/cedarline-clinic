import styled, { css } from "styled-components";

// The widget's styled components. styled-components gives each one its own generated class
// name, and mount.tsx puts the CSS inside the widget's Shadow DOM, so these styles never
// touch the partner page and the partner page's styles never touch the widget.

// Shadow DOM blocks the partner page's CSS selectors, but inherited properties (font, colour,
// line height) still flow in from the host element, so the card sets all of them itself.
export const Card = styled.section`
  container-type: inline-size; /* lets the time grid adapt to the widget's own width */
  display: block;
  max-width: 420px;
  padding: ${({ theme }) => theme.space(5)};
  border: 1px solid ${({ theme }) => theme.colors.borderSubtle};
  border-radius: ${({ theme }) => theme.radius.lg};
  background: ${({ theme }) => theme.colors.surface};
  box-shadow:
    0 1px 2px rgba(15, 23, 42, 0.06),
    0 8px 24px rgba(15, 23, 42, 0.06);
  color: ${({ theme }) => theme.colors.text};
  font-family: ${({ theme }) => theme.font};
  font-size: ${({ theme }) => theme.fontSize.base};
  font-weight: 400;
  line-height: 1.5;
  letter-spacing: normal;
  text-align: left;

  *,
  *::before,
  *::after {
    box-sizing: border-box;
  }
`;

export const Title = styled.h2`
  margin: 0;
  color: ${({ theme }) => theme.colors.heading};
  font-size: ${({ theme }) => theme.fontSize.lg};
  font-weight: 700;
  line-height: 1.3;
`;

export const Intro = styled.p`
  margin: ${({ theme }) => theme.space(1)} 0 0;
  color: ${({ theme }) => theme.colors.muted};
  font-size: ${({ theme }) => theme.fontSize.md};
`;

export const Field = styled.div`
  margin-top: ${({ theme }) => theme.space(4)};
`;

export const Label = styled.label`
  display: block;
  font-size: ${({ theme }) => theme.fontSize.md};
  font-weight: 600;
`;

// Shared by the select and the date input, so every form control looks the same.
const control = css`
  display: block;
  width: 100%;
  margin-top: ${({ theme }) => theme.space(1)};
  padding: 10px 12px;
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.radius.md};
  background: ${({ theme }) => theme.colors.surface};
  color: inherit;
  font: inherit;

  &:focus {
    outline: none;
    border-color: ${({ theme }) => theme.colors.brand[600]};
    box-shadow: ${({ theme }) => theme.focusRing};
  }

  &[aria-invalid="true"] {
    border-color: ${({ theme }) => theme.colors.error};
  }
`;

export const Select = styled.select`
  ${control}
`;

export const Input = styled.input`
  ${control}
`;

// A transient prop ($tone): styled-components uses it for styling and does not pass it to the <p>.
export const Hint = styled.p<{ $tone?: "muted" | "error" }>`
  margin: ${({ theme }) => theme.space(1)} 0 0;
  color: ${({ theme, $tone = "muted" }) => ($tone === "error" ? theme.colors.error : theme.colors.muted)};
  font-size: ${({ theme }) => theme.fontSize.sm};
`;

export const TimeFieldset = styled.fieldset`
  min-width: 0;
  margin: ${({ theme }) => theme.space(4)} 0 0;
  padding: 0;
  border: 0;
`;

export const Legend = styled.legend`
  margin-bottom: ${({ theme }) => theme.space(2)};
  padding: 0;
  font-size: ${({ theme }) => theme.fontSize.md};
  font-weight: 600;
`;

export const TimeGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: ${({ theme }) => theme.space(2)};

  /* A container query: on a narrow partner sidebar, show two columns instead of three. */
  @container (max-width: 300px) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
`;

// Real radio buttons (keyboard and screen reader friendly), drawn as pills.
export const TimeOption = styled.label`
  position: relative;
  display: block;
  cursor: pointer;

  input {
    position: absolute;
    inset: 0;
    margin: 0;
    opacity: 0;
    cursor: pointer;
  }

  span {
    display: block;
    padding: ${({ theme }) => theme.space(2)} ${({ theme }) => theme.space(1)};
    border: 1px solid ${({ theme }) => theme.colors.border};
    border-radius: ${({ theme }) => theme.radius.full};
    font-size: ${({ theme }) => theme.fontSize.md};
    font-weight: 500;
    text-align: center;
    transition:
      background-color 150ms ease,
      border-color 150ms ease;
  }

  &:hover input:not(:checked) + span {
    border-color: ${({ theme }) => theme.colors.brand[600]};
    background: ${({ theme }) => theme.colors.brand[50]};
  }

  input:checked + span {
    border-color: ${({ theme }) => theme.colors.brand[700]};
    background: ${({ theme }) => theme.colors.brand[700]};
    color: #ffffff;
  }

  input:focus-visible + span {
    box-shadow: ${({ theme }) => theme.focusRing};
  }

  @media (prefers-reduced-motion: reduce) {
    span {
      transition: none;
    }
  }
`;

// Always on the page with a fixed height, so text appearing in it does not push anything down.
export const Summary = styled.p`
  min-height: 24px;
  margin: ${({ theme }) => theme.space(4)} 0 0;
  color: ${({ theme }) => theme.colors.brand[800]};
  font-size: ${({ theme }) => theme.fontSize.md};
  font-weight: 600;
`;

export const ContinueLink = styled.a`
  display: block;
  margin-top: ${({ theme }) => theme.space(2)};
  padding: ${({ theme }) => theme.space(3)} ${({ theme }) => theme.space(4)};
  border-radius: ${({ theme }) => theme.radius.full};
  background: ${({ theme }) => theme.colors.brand[700]};
  color: #ffffff;
  font-weight: 600;
  text-align: center;
  text-decoration: none;

  &:hover {
    background: ${({ theme }) => theme.colors.brand[800]};
  }

  &:focus-visible {
    outline: none;
    box-shadow: ${({ theme }) => theme.focusRing};
  }

  &[aria-disabled="true"] {
    background: ${({ theme }) => theme.colors.borderSubtle};
    color: ${({ theme }) => theme.colors.muted};
    cursor: not-allowed;
  }
`;

export const Footnote = styled.p`
  margin: ${({ theme }) => theme.space(3)} 0 0;
  color: ${({ theme }) => theme.colors.muted};
  font-size: ${({ theme }) => theme.fontSize.sm};
  text-align: center;
`;

// Text for screen readers only.
export const VisuallyHidden = styled.span`
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
`;
