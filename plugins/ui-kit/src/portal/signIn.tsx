import { createFrontendModule } from '@backstage/frontend-plugin-api';
import {
  SignInPageBlueprint,
  type SignInPageProps,
} from '@backstage/plugin-app-react';
import type { ComponentType, ReactNode } from 'react';
import { DevexMark } from './DevexMark';
import './signIn.css';

export interface DevexSignInOptions {
  brand: ReactNode;
  logo?: ReactNode;
  heading: ReactNode;
  description?: ReactNode;
  help?: ReactNode;
  footer?: ReactNode;
  className?: string;
  /** The host owns its providers, session and sign-out behavior. */
  signIn: ComponentType<SignInPageProps>;
}

export function createDevexSignInPage(options: DevexSignInOptions) {
  const {
    brand,
    logo = <DevexMark />,
    heading,
    description,
    help,
    footer,
    className = '',
    signIn: Provider,
  } = options;
  function SignIn(props: SignInPageProps) {
    return (
      <div className={`dx-login ${className}`}>
        <div className="dx-login-content">
          <div className="dx-login-brand">
            {logo}
            {brand}
          </div>
          <section
            className="dx-login-panel"
            aria-labelledby="dx-login-heading"
          >
            <h1 id="dx-login-heading">{heading}</h1>
            {description && (
              <div className="dx-login-description">{description}</div>
            )}
            <Provider {...props} />
            {help && <div className="dx-login-help">{help}</div>}
          </section>
          {footer && <footer>{footer}</footer>}
        </div>
      </div>
    );
  }
  return createFrontendModule({
    pluginId: 'app',
    extensions: [
      SignInPageBlueprint.make({ params: { loader: async () => SignIn } }),
    ],
  });
}
