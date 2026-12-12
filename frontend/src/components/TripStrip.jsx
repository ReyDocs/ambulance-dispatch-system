/* Group members: <MEMBERS> */
// A trip drawn as a line map: stops joined by coloured segments that fill in
// while the map animates. Used by Dispatch (two legs) and Route (one leg).
//
// stops:    [{ name, type, note?, incident? }]
// segments: [{ color, minutes, label?, via?: [names], fill: 0..1 }]
//           segments[i] joins stops[i] and stops[i + 1]
// total:    { label, minutes }

import { Fragment } from 'react'
import PlaceIcon from './PlaceIcon.jsx'

export default function TripStrip({ stops, segments, total }) {
  return (
    <div className="trip">
      <ol className="trip-line">
        {stops.map((stop, i) => (
          <Fragment key={`${i}-${stop.name}`}>
            <li className={`trip-stop${stop.incident ? ' is-incident' : ''}`}>
              <span className="trip-rail">
                <PlaceIcon type={stop.type} size={stop.type === 'barangay' ? 16 : 22} />
              </span>
              <span className="trip-text">
                <span className="trip-name">{stop.name}</span>
                {stop.note && <span className="trip-note">{stop.note}</span>}
              </span>
            </li>
            {segments[i] && (
              <li className="trip-segment" style={{ '--leg': segments[i].color, '--fill': segments[i].fill }}>
                <span className="trip-rail"><span className="trip-track" /></span>
                <span className="trip-text">
                  <span className="trip-minutes">
                    {segments[i].label && <>{segments[i].label}, </>}
                    {segments[i].minutes} min
                  </span>
                  {segments[i].via?.length > 0 && <span className="trip-note">via {segments[i].via.join(', ')}</span>}
                </span>
              </li>
            )}
          </Fragment>
        ))}
      </ol>
      {total && (
        <p className="trip-total">
          <span>{total.label}</span>
          <strong>{total.minutes}</strong> min
        </p>
      )}
    </div>
  )
}
