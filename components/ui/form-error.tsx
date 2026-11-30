// FormError: a step's error ("Pick two different people.") as an error Alert with an
// icon, in place of the old line of red text. Renders nothing while there's no error;
// the Alert's role="alert" makes screen readers read it out as soon as it appears.
import { Alert, IconError } from "./alert";

export default function FormError({ children }: { children?: string }) {
  if (!children) return null;
  return <Alert variant="error" icon={<IconError />} className="alert-in form-error">{children}</Alert>;
}
