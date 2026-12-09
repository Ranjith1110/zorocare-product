import { useState } from 'react';
import { FieldError } from '../../../../server/src/care/validationRules';
import type { FieldErrors, Rule } from '../../../../server/src/care/validationRules';
import { CareApiError } from './careApi';

export type FieldFeedback = { error?: string; rule?: Rule; onValidated?: (error?: string) => void };

function focusField(fields: FieldErrors) {
    const origin=document.activeElement?.closest('form,[role="dialog"]') ?? document;
    const find=(root:ParentNode)=>Array.from(root.querySelectorAll<HTMLElement>('input[name],textarea[name],select[name]'))
        .find(control=>Object.hasOwn(fields,control.getAttribute('name')??'') && !control.hasAttribute('disabled'));
    const target=find(origin)??(origin===document?undefined:find(document));
    if(target)window.requestAnimationFrame(()=>target.focus());
    return !!target;
}

export function useFormValidation() {
    const [errors,setErrors]=useState<FieldErrors>({});
    const [general,setGeneral]=useState<string>();
    function setField(key:string,error?:string) {
        setErrors(old=>{
            if(old[key]===error)return old;
            const next={...old};
            if(error) next[key]=error;
            else delete next[key];
            return next;
        });
    }
    function field(name:string,rule?:Rule) {
        return {name,rule,error:errors[name],onValidated:(error?:string)=>setField(name,error)};
    }
    function report(error:unknown) {
        const fields=error instanceof FieldError||error instanceof CareApiError?error.fields:{};
        if(Object.keys(fields).length){setErrors(fields);setGeneral(focusField(fields)?undefined:Object.values(fields)[0]);}
        else setGeneral(error instanceof Error?error.message:'Unable to complete this operation.');
    }
    function check(task:()=>void) {
        try {task();setErrors({});setGeneral(undefined);return true;}
        catch(error) {report(error);return false;}
    }
    return {field,errors,general,setField,report,check};
}
