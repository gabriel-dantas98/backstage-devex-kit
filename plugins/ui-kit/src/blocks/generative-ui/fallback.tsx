export const UiFallback = ({ reason }: { reason: string }) => (
  <p className="dk-fallback" role="note">
    {reason}
  </p>
);
