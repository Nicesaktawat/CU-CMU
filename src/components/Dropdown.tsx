"use client";

import * as Select from "@radix-ui/react-select";
import {Check,ChevronDown,ChevronUp} from "lucide-react";

type Item={value:string; label:string};
export default function Dropdown({label,value,items,onChange,id,placeholder}:{
  label:string;value:string;items:Item[];onChange:(value:string)=>void;id?:string;placeholder?:string;
}) {
  return <Select.Root value={value} onValueChange={onChange}>
    <Select.Trigger id={id} className="select-trigger" aria-label={label}>
      <Select.Value placeholder={placeholder}/><Select.Icon asChild><ChevronDown size={15}/></Select.Icon>
    </Select.Trigger>
    <Select.Content className="select-popup" position="popper" sideOffset={5} collisionPadding={12}>
      <Select.ScrollUpButton className="select-scroll"><ChevronUp size={14}/></Select.ScrollUpButton>
      <Select.Viewport>{items.map(item=><Select.Item value={item.value} key={item.value} className="select-item">
        <Select.ItemText>{item.label}</Select.ItemText><Select.ItemIndicator><Check size={15}/></Select.ItemIndicator>
      </Select.Item>)}</Select.Viewport>
      <Select.ScrollDownButton className="select-scroll"><ChevronDown size={14}/></Select.ScrollDownButton>
    </Select.Content>
  </Select.Root>;
}
