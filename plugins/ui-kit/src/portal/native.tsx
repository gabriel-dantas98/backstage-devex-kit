import {
  isValidElement,
  lazy,
  Suspense,
  type ReactElement,
  type ReactNode,
} from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { coreExtensionData } from '@backstage/frontend-plugin-api';
import {
  PlatformIcon,
  type PlatformIconName,
} from '@devex-kit/backstage-plugin-ui-kit-react';
import './native.css';

const Home = lazy(() =>
  import('./home').then(m => ({ default: m.PortalHome })),
);
const Index = lazy(() =>
  import('./catalog').then(m => ({ default: m.CatalogIndex })),
);
const Overview = lazy(() =>
  import('./entity').then(m => ({ default: m.CatalogOverview })),
);

// Preserve the original extension's routes, inputs, metadata and lazy boundaries.
export function decoratePage(render: (element: ReactElement) => ReactElement) {
  return function* decorate<T extends { id: string; value: unknown }>(
    original: () => Iterable<T>,
  ) {
    for (const data of original()) {
      if (
        data.id === coreExtensionData.reactElement.id &&
        isValidElement(data.value)
      )
        yield coreExtensionData.reactElement(render(data.value));
      else yield data;
    }
  };
}

function CatalogView({ children }: { children: ReactNode }) {
  const [params, setParams] = useSearchParams();
  const native =
    params.get('view') === 'filters' ||
    Array.from(params.keys()).some(key => key.startsWith('filters['));
  return (
    <>
      <div className="dx-mode">
        <button
          type="button"
          onClick={() => setParams(native ? {} : { view: 'filters' })}
        >
          <PlatformIcon name="layers" size={15} />
          {native ? 'Back to catalog' : 'Advanced filters'}
        </button>
      </div>
      {native ? (
        children
      ) : (
        <Suspense fallback={null}>
          <Index />
        </Suspense>
      )}
    </>
  );
}

export const devexPages = {
  home: decoratePage(content => (
    <Suspense fallback={null}>
      <Home>{content}</Home>
    </Suspense>
  )),
  catalog: decoratePage(content => <CatalogView>{content}</CatalogView>),
  overview: decoratePage(content => (
    <>
      <Suspense fallback={null}>
        <Overview />
      </Suspense>
      <div className="dx-contributions">{content}</div>
    </>
  )),
};

export function portalFrame(options: {
  title: string;
  icon: PlatformIconName;
  description: string;
  action?: { to: string; title: string };
}) {
  return decoratePage(content => (
    <div className="dx-native">
      <div className="dx-native-heading">
        <span>
          <PlatformIcon name={options.icon} size={22} />
        </span>
        <div>
          <h1>{options.title}</h1>
          <p>{options.description}</p>
        </div>
        {options.action && (
          <Link to={options.action.to}>
            {options.action.title}
            <PlatformIcon name="chevron-right" size={16} />
          </Link>
        )}
      </div>
      <div className="dx-native-body">{content}</div>
    </div>
  ));
}
