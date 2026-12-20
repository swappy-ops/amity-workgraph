// FilterBar — horizontal filter strip with toggle chips.
// Props:
//   filters: { source: {faculty, student}, type: {internship, freelance, 'part-time', project}, comp: {paid, stipend, unpaid} }
//   onChange: (group, key, value) => void
//   onClear: () => void

const GROUPS = [
  {
    group: 'source',
    label: 'Posted by',
    options: [
      ['faculty', 'Faculty'],
      ['student', 'Students'],
    ],
  },
  {
    group: 'type',
    label: 'Type',
    options: [
      ['internship', 'Internship'],
      ['freelance', 'Freelance'],
      ['part-time', 'Part-time'],
      ['project', 'Project'],
    ],
  },
  {
    group: 'comp',
    label: 'Pay',
    options: [
      ['paid', 'Paid'],
      ['stipend', 'Stipend'],
      ['unpaid', 'Unpaid'],
    ],
  },
];

export default function FilterBar({ filters, onChange, onClear }) {
  return (
    <div className="filter-strip" role="group" aria-label="Filter opportunities">
      {GROUPS.map(({ group, label, options }) => (
        <div className="filter-group" key={group}>
          <span className="filter-label">{label}</span>
          <div className="filter-chips">
            {options.map(([key, text]) => {
              const on = filters[group][key];
              return (
                <button
                  key={key}
                  type="button"
                  id={`f-${key}`}
                  className={`chip ${on ? 'on' : ''}`}
                  aria-pressed={on}
                  onClick={() => onChange(group, key, !on)}
                >
                  {text}
                </button>
              );
            })}
          </div>
        </div>
      ))}
      <button className="filter-clear" onClick={onClear} id="filter-clear">
        Clear filters
      </button>
    </div>
  );
}
