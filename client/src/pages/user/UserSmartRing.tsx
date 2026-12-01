import { Bluetooth, Package, Ruler, Watch } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { MemberHeading, MemberNotice } from '../../components/user/MemberShared';

export default function UserSmartRing() {
    const [params, setParams] = useSearchParams();
    const showOrder = params.get('view') === 'order';
    return <div className="member-portal member-inner">
        <MemberHeading title="Smart Ring" description="Explore the ZoroCare ring and check order and device connection availability." />
        <section className="member-feature member-ring" data-color="violet">
            <div><span className="member-icon"><Watch size={25} aria-hidden="true" /></span>
                <h2>ZoroCare Smart Ring</h2>
                <p>Device monitoring and synchronization will be available for supported hardware after pairing is connected.</p>
                <button className="member-primary" type="button" aria-expanded={showOrder} aria-controls="ring-order"
                    onClick={() => setParams(showOrder ? {} : { view: 'order' })}>View Smart Ring ordering</button>
            </div>
            <img src="/home/ecosystem-features/smart-ring.png" alt="Black ZoroCare ring showing its internal sensors" />
        </section>
        {showOrder && <section id="ring-order" className="member-panel member-flow">
            <h2><Ruler size={20} aria-hidden="true" /> Smart Ring order</h2>
            <ol className="member-stepper" aria-label="Order requirements"><li>1. Beneficiary</li><li>2. Size</li><li>3. Delivery</li><li>4. Review and payment</li></ol>
            <MemberNotice title="Ordering is unavailable">
                A verified sizing guide, stock, price and delivery integration are required before orders can open.
            </MemberNotice>
        </section>}
        <div className="member-choice-grid">
            <section className="member-panel"><h2><Bluetooth size={20} aria-hidden="true" /> Device connection</h2>
                <p>Pairing and measurements are unavailable until a supported device integration is connected.</p></section>
            <section className="member-panel"><h2><Package size={20} aria-hidden="true" /> Order tracking</h2>
                <p>Shipment status will be available once the order and delivery integration is active.</p></section>
        </div>
    </div>;
}
