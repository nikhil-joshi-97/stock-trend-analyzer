import './Brand.css';
export default function Brand() {
  return <a className="brand flex items-center gap-2.5 font-extrabold leading-none" href="/" aria-label="StoxMap home">
    <img className="block flex-none" src="/stoxmap.svg" alt="" width="42" height="42"/>
    <span>StoxMap<small>TERMINAL</small></span>
  </a>;
}
