// Flat grid of highlight cells: hairline borders, no glow, tilt or hover motion.
const BentoHighlights = ({ items }) => (
  <ul className="grid w-full grid-cols-1 gap-3 sm:grid-cols-2">
    {items.map((item, index) => (
      <li
        key={index}
        className="flex min-h-[180px] flex-col justify-between rounded-[4px] border border-rule p-5"
      >
        <div className="text-accent">
          {item.icon ? (
            <span aria-hidden="true">{item.icon}</span>
          ) : (
            <span className="label-mono">{item.label}</span>
          )}
        </div>
        <div>
          <h3 className="mb-1 text-lg font-normal leading-[1.25] text-text-primary">
            {item.title}
          </h3>
          <p className="text-sm leading-5 text-accent">{item.description}</p>
        </div>
      </li>
    ))}
  </ul>
);

export default BentoHighlights;
