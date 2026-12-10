import './Brand.css';
export default function Brand() {
  return <a className="brand" href="/" aria-label="StoxMap home">
    <img className="brand-mark" src="/stoxmap.svg" alt="" width="42" height="42"/>
    <span>StoxMap<small>TERMINAL</small></span>
  </a>;
}
