export function Surface({
  as: Component = 'div',
  variant = 'default',
  padding = 'md',
  className = '',
  children,
  ...props
}) {
  const variantClass =
    variant !== 'default' ? `ui-surface--${variant}` : '';

  const classes = [
    'ui-surface',
    variantClass,
    `ui-surface--pad-${padding}`,
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <Component className={classes} {...props}>
      {children}
    </Component>
  );
}
