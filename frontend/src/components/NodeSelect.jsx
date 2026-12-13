/* Group members: <MEMBERS> */
// Type-to-filter place picker (an accessible combobox), grouped by type and
// sorted by name. Arrow keys move, Enter picks, Escape closes.
//
// With onSubmitText (Lookup), Enter with no option highlighted sends the typed
// text as-is, so a misspelt name reaches the backend and gets its "not found".

import { useEffect, useId, useMemo, useState } from 'react'
import PlaceIcon from './PlaceIcon.jsx'

const ALL_TYPES = ['district', 'hospital', 'station']
const GROUP_LABELS = { district: 'Districts', hospital: 'Hospitals', station: 'Ambulance stations' }

export default function NodeSelect({ id, nodes, value, onChange, placeholder, types = ALL_TYPES, onSubmitText }) {
  const listId = useId()
  const [text, setText] = useState(value)
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)

  useEffect(() => setText(value), [value])

  // --- Options that match the typed text ---

  const groups = useMemo(() => {
    const query = text.trim().toLowerCase()
    const showAll = !query || text === value
    return types
      .map((type) => ({
        type,
        nodes: nodes
          .filter((n) => n.type === type && (showAll || n.name.toLowerCase().includes(query)))
          .sort((a, b) => a.name.localeCompare(b.name)),
      }))
      .filter((g) => g.nodes.length)
  }, [nodes, types, text, value])
  const options = groups.flatMap((g) => g.nodes)
  const optionId = (i) => `${listId}-option-${i}`

  useEffect(() => {
    if (active >= 0) document.getElementById(`${listId}-option-${active}`)?.scrollIntoView({ block: 'nearest' })
  }, [active, listId])

  // --- Choosing ---

  function choose(node) {
    setText(node.name)
    setOpen(false)
    setActive(-1)
    onChange(node.name)
  }

  // An exact (case-insensitive) match, else the first option, else nothing.
  function bestMatch() {
    const query = text.trim().toLowerCase()
    if (!query) return null
    return options.find((n) => n.name.toLowerCase() === query) || options[0] || null
  }

  function onKeyDown(e) {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setOpen(true)
      setActive((i) => Math.min(i + 1, options.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((i) => Math.max(i - 1, 0))
    } else if (e.key === 'Enter') {
      e.preventDefault()
      if (open && active >= 0 && options[active]) choose(options[active])
      else if (onSubmitText) {
        setOpen(false)
        if (text.trim()) onSubmitText(text.trim())
      } else if (bestMatch()) choose(bestMatch())
    } else if (e.key === 'Escape') {
      setOpen(false)
      setActive(-1)
      if (!onSubmitText) setText(value)
    }
  }

  function onBlur() {
    setOpen(false)
    setActive(-1)
    if (onSubmitText) return
    if (!text.trim()) {
      if (value) onChange('')
      return
    }
    const match = options.find((n) => n.name.toLowerCase() === text.trim().toLowerCase())
    if (match) choose(match)
    else setText(value)
  }

  // --- Render ---

  let index = -1
  return (
    <div className="combo">
      <input
        id={id}
        type="text"
        role="combobox"
        autoComplete="off"
        spellCheck="false"
        aria-autocomplete="list"
        aria-expanded={open}
        aria-controls={listId}
        aria-activedescendant={open && active >= 0 ? optionId(active) : undefined}
        value={text}
        placeholder={placeholder}
        onChange={(e) => {
          setText(e.target.value)
          setOpen(true)
          setActive(-1)
        }}
        onFocus={(e) => {
          e.target.select()
          setOpen(true)
        }}
        onClick={() => setOpen(true)}
        onBlur={onBlur}
        onKeyDown={onKeyDown}
      />
      <ul id={listId} role="listbox" className="combo-list" hidden={!open}>
        {groups.map((group) => (
          <li key={group.type} role="presentation">
            <div className="combo-group" aria-hidden="true">{GROUP_LABELS[group.type]}</div>
            <ul role="group" aria-label={GROUP_LABELS[group.type]}>
              {group.nodes.map((node) => {
                index += 1
                const i = index
                return (
                  <li
                    key={node.name}
                    id={optionId(i)}
                    role="option"
                    aria-selected={node.name === value}
                    className={`combo-option${i === active ? ' is-active' : ''}`}
                    onMouseDown={(e) => e.preventDefault()}
                    onMouseEnter={() => setActive(i)}
                    onClick={() => choose(node)}
                  >
                    <PlaceIcon type={node.type} size={node.type === 'district' ? 12 : 16} />
                    {node.name}
                  </li>
                )
              })}
            </ul>
          </li>
        ))}
        {options.length === 0 && (
          <li role="presentation" className="combo-empty">
            No place matches “{text.trim()}”.{onSubmitText && ' Press Enter to look it up anyway.'}
          </li>
        )}
      </ul>
    </div>
  )
}
