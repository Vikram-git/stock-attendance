/** Exact La Patisserie Madras icing-drip scene (pink top + teal bottom flow). */
export default function DripScene({ className = '' }) {
  return (
    <div className={`drip-scene ${className}`} aria-hidden="true">
      <div className="drip-layer drip-flow">
        <div className="drip-flow-strip">
          <span />
          <span className="mirror" />
          <span />
          <span className="mirror" />
        </div>
      </div>
      <div className="drip-layer drip-top" />
      <div className="drip-shine" />
    </div>
  )
}
