'use client';

import { Field, Input, Select, Textarea } from './ui';

export interface ConsultValues { illness: string; medicine_name: string; consumption_time: string }
export const EMPTY_CONSULT: ConsultValues = { illness: '', medicine_name: '', consumption_time: '' };

/** Illness / medicine / consumption-time fields shared by both consultation forms. */
export default function ConsultFields({ value, onChange, capitalised }: { value: ConsultValues; onChange: (v: ConsultValues) => void; capitalised?: boolean }) {
  const opts = ['morning', 'afternoon', 'evening'];
  return (
    <>
      <Field label="Illness" htmlFor="illness"><Textarea id="illness" rows={3} placeholder="Describe the illness..." value={value.illness} onChange={(e) => onChange({ ...value, illness: e.target.value })} required /></Field>
      <Field label="Medicine Name" htmlFor="medicine_name"><Input id="medicine_name" placeholder="Enter prescribed medicine..." value={value.medicine_name} onChange={(e) => onChange({ ...value, medicine_name: e.target.value })} required /></Field>
      <Field label="Consumption Time" htmlFor="consumption_time">
        <Select id="consumption_time" value={value.consumption_time} onChange={(e) => onChange({ ...value, consumption_time: e.target.value })} required>
          <option value="" disabled>Select Consumption Time</option>
          {opts.map((o) => { const v = capitalised ? o[0].toUpperCase() + o.slice(1) : o; return <option key={o} value={v}>{o[0].toUpperCase() + o.slice(1)}</option>; })}
        </Select>
      </Field>
    </>
  );
}
