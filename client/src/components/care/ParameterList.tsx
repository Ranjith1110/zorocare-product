import { FiPlus, FiTrash2 } from 'react-icons/fi';
import Button from '../common/Button';
import { maxParameters } from '../../../../server/src/care/healthRules';
import { Field } from './CareUi';

/** Dynamic list of checkup parameters. Row errors arrive as `parameters.<row>` and the list error as `parameters`. */
export function ParameterList({value,onChange,errors,disabled,clear}:{value:string[];onChange:(next:string[])=>void;errors:Record<string,string>;disabled?:boolean;clear?:(key:string)=>void}) {
    return <fieldset className="grid min-w-0 gap-2 md:col-span-2" aria-describedby="parameters-hint" disabled={disabled}>
        <legend className="mb-1 text-sm font-medium text-fg">Parameters <span aria-hidden="true">*</span></legend>
        <p id="parameters-hint" className="text-xs text-fg-muted">Add every test or parameter included. Duplicates and empty rows are not allowed. At most {maxParameters}.</p>
        {value.map((item,index)=><div key={index} className="flex min-w-0 items-start gap-2">
            <div className="min-w-0 flex-1"><Field label={'Parameter '+(index+1)} name={'parameters.'+index} value={item} maxLength={120}
                error={errors['parameters.'+index]} onChange={e=>{clear?.('parameters.'+index);clear?.('parameters');onChange(value.map((row,at)=>at===index?e.target.value:row));}}/></div>
            <Button variant="neutral" className="mt-6 shrink-0" aria-label={'Remove parameter '+(index+1)} disabled={value.length<=1}
                onClick={()=>onChange(value.filter((_,at)=>at!==index))} icon={<FiTrash2 className="h-4 w-4"/>}>{null}</Button>
        </div>)}
        {errors.parameters&&<p role="alert" className="text-xs font-medium text-danger">{errors.parameters}</p>}
        <div><Button variant="neutral" disabled={value.length>=maxParameters} icon={<FiPlus className="h-4 w-4"/>} onClick={()=>onChange([...value,''])}>Add parameter</Button></div>
    </fieldset>;
}
