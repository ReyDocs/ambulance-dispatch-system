/* Group members: <MEMBERS> */
// Dropdown of nodes, grouped by type and sorted by name.

const GROUP_LABELS = { barangay: 'Barangays', hospital: 'Hospitals', station: 'Stations' }

export default function NodeSelect({ nodes, value, onChange, placeholder, types = ['barangay', 'hospital', 'station'] }) {
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">{placeholder}</option>
      {types.map((type) => (
        <optgroup key={type} label={GROUP_LABELS[type]}>
          {nodes
            .filter((n) => n.type === type)
            .map((n) => n.name)
            .sort()
            .map((name) => (
              <option key={name} value={name}>{name}</option>
            ))}
        </optgroup>
      ))}
    </select>
  )
}
