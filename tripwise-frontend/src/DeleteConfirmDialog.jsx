import {useId,useLayoutEffect,useRef} from 'react'

export default function ConfirmDialog({title,children,confirmLabel='Remove',onConfirm,onCancel}){
  const ref=useRef(null),id=useId()
  useLayoutEffect(()=>{
    const dialog=ref.current
    dialog.showModal()
    return ()=>dialog.close()
  },[])
  return <dialog ref={ref} className="confirmDialog" aria-labelledby={id+'title'} aria-describedby={id+'text'}
    onCancel={e=>{e.preventDefault();onCancel()}}
    onClick={e=>{if(e.target===e.currentTarget)onCancel()}}>
    <div>
      <h3 id={id+'title'}>{title}</h3>
      <p id={id+'text'}>{children}</p>
      <div className="confirmActions">
        <button type="button" className="chip" autoFocus onClick={onCancel}>Cancel</button>
        <button type="button" className="confirmButton" onClick={onConfirm}>{confirmLabel}</button>
      </div>
    </div>
  </dialog>
}
