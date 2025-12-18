// Namespace + public loader
frappe.provide("frappe.info_card");

function clearInfoCardField() {
  try {
    const frm: any = (window as any).cur_frm;
    const fld = frm?.fields_dict?.["info_card"];
    if (fld && fld.$wrapper && typeof fld.$wrapper.html === "function") {
      fld.$wrapper.html("");
    }
  } catch (_) {
    // no-op
  }
}

async function getTicketMeta(): Promise<any | null> {
  try {
    // Ensure doctype metadata is loaded
    if ((frappe.model as any)?.with_doctype) {
      await (frappe.model as any).with_doctype("Ticket");
    }
  } catch (_) { }
  try {
    return (frappe as any).get_meta ? (frappe as any).get_meta("Ticket") : null;
  } catch (_) {
    return null;
  }
}

function formatValue(value: any, df: any, docCtx: any) {
  try {
    if (df && (frappe as any).format) {
      return (frappe as any).format(value, df, { fieldname: df.fieldname, df, doc: docCtx, inline: true });
    }
  } catch (_) { }
  return value ?? "";
}

function renderInfoCard(wrapper: any, meta: any, data: Record<string, any> | null) {

  const notFound = `<div id="frappe-info-card" class="text-muted frappe-card" style="padding:18px 20px;border-radius:8px;background:var(--card-bg);border:1px solid var(--border-color);box-shadow:0 2px 8px rgba(0,0,0,0.03);font-size:0.95rem;">${__("No data found")}</div>`;
  if (!data) {
    wrapper.html(notFound);
    return;
  }

  // Group fields into sections
  const sections = [
    {
      title: __("Customer"),
      icon: "fa-user",
      fields: [
        "main_customer_name",
        "main_customer_email",
      ],
    },
    {
      title: __("Equipment"),
      icon: "fa-microchip",
      fields: [
        "main_eqp_serial_no",
        "main_eqp_model",
        "main_eqp_family",
        "main_eqp_item_code",
        "main_eqp_group",
        "main_eqp_error_version",
        "main_eqp_mppt_number",
        "main_eqp_phase",
        "main_eqp_start_firmware",
        "main_eqp_end_firmware",
        "main_eqp_type",
        "main_uf_installation",
        "service_partner_company",
        "distributor",
      ],
    },
  ];

  const findDf = (fn: string) => meta?.fields?.find((f: any) => f.fieldname === fn);

  // Função para renderizar cada campo
  function renderField(fn: string) {
    const df = findDf(fn);
    const label = df?.label || fn;
    const value = data ? data[fn] : undefined;
    let formatted: any = formatValue(value, df, data);

    if (formatted === null || formatted === undefined || formatted === "") {
      formatted = `<span class="text-muted">—</span>`;
    }

    // Tooltip para valores longos
    const tooltip = value && String(value).length > 18 ? `title="${String(value).replace(/"/g, '&quot;')}"` : "";

    // Estilo dos dados
    const dataStyle = `
      text-size-adjust:100%;
      font-family:InterVariable, Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, 'Fira Sans', 'Droid Sans', 'Helvetica Neue', sans-serif;
      font-size:13px;
      font-variation-settings:'opsz' 24;
      font-weight:420;
      letter-spacing:0.26px;
      line-height:19.5px;
      text-align:left;
    `;
    const labelStyle = `
      text-size-adjust:100%;
      font-family:InterVariable, Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, 'Fira Sans', 'Droid Sans', 'Helvetica Neue', sans-serif;
      font-size:13px;
      font-variation-settings:'opsz' 24;
      font-weight:bold;
      letter-spacing:0.26px;
      line-height:19.5px;
      text-align:left;
      color:var(--text-muted);
      min-width:120px;
    `;

    // Responsividade: col-12 em telas pequenas, col-6 em médias+
    return `
      <div class="col-12 col-md-6 mb-2">
        <div class="d-flex align-items-center frappe-control" style="gap:10px;padding:6px 0;border-radius:6px;">
          <span class="text-muted" style="${labelStyle}">${label}:</span>
          <span class="control-value" style="${dataStyle}max-width:220px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;" ${tooltip}>${formatted}</span>
        </div>
      </div>
    `;
  }

  // Renderizar seções
  // Estilo do header e sessões
  const headerSectionStyle = `
    text-size-adjust:100%;
    font-family:InterVariable, Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, 'Fira Sans', 'Droid Sans', 'Helvetica Neue', sans-serif;
    font-size:16px;
    font-variation-settings:'opsz' 24;
    font-weight:600;
    letter-spacing:0.24px;
    line-height:24px;
    text-align:left;
  `;
  const sectionsHtml = sections.map(sec => {
    const iconHtml = `<i class="fa ${sec.icon} text-primary" style="margin-right:8px;font-size:1em;"></i>`;
    const fieldsHtml = sec.fields.map(renderField).join("");
    return `
      <div class="mb-3">
        <div class="mb-2" style="${headerSectionStyle}display:flex;align-items:center;gap:4px;">${iconHtml}${sec.title}</div>
        <div class="row">${fieldsHtml}</div>
      </div>
    `;
  }).join("");

  // Card final com docname e workflow state
  // Busca docname e workflow_state do ticket, com fallback para debug
  let docname = "";
  let workflowState = "";
  if (data) {
    docname = data['name'] || data['ticket_docname'] || data['docname'] || "";
    workflowState = data['workflow_state'] || data['state'] || data['status'] || "";
  }
  // Fallback for debugging
  if (!docname && !workflowState) {
    docname = __("(no docname)");
    workflowState = __("(no state)");
  }

  // Visual block next to title, responsive with Bootstrap
  // The name becomes a link to the Ticket document
  const indicatorStyle = "px-2 d-inline-flex align-items-center";
  const indicatorInlineStyle = "display:flex;align-items:center;min-height:28px;padding:0 8px;";
  const noDocnameText = __("(no docname)");
  const docLink = docname && docname !== noDocnameText ? `<a href=\"/app/ticket/${docname}\" target=\"_blank\" style=\"text-decoration:none;color:inherit;\"><span class=\"indicator-pill indicator gray ${indicatorStyle}\" style=\"${indicatorInlineStyle}cursor:pointer;\">${docname}</span></a>` : `<span class=\"indicator-pill indicator gray ${indicatorStyle}\" style=\"${indicatorInlineStyle}\">${docname}</span>`;
  const infoBlock = `
    <div class=\"d-flex flex-wrap align-items-center\" style=\"gap:16px;margin-left:0;margin-bottom:2px;\">
      ${docLink}
      <span class=\"indicator-pill indicator yellow ${indicatorStyle}\" style=\"${indicatorInlineStyle}\">${workflowState}</span>
    </div>
  `;

  const html = `
    <div id="frappe-info-card" class="frappe-card" style="border-radius:10px;overflow:hidden;margin-bottom:12px;border:1px solid var(--border-color);background:var(--card-bg);">
      <div class="card-header" style="padding:12px 20px;background:var(--card-bg);border-bottom:1px solid var(--border-color);display:flex;flex-direction:column;align-items:flex-start;gap:4px;${headerSectionStyle}">
        <div style="display:flex;align-items:center;gap:8px;">
          <i class="fa fa-id-card text-primary" style="font-size:1em;"></i>${__("Ticket Card")}
        </div>
        ${infoBlock}
      </div>
      <div class="card-body" style="padding:20px 20px 12px 20px;">
        ${sectionsHtml}
      </div>
    </div>
  `;
  wrapper.html(html);
}

const info_card = {
  async loadInfoCardField() {
    // Validate environment/context
    if (!cur_frm?.doc || !cur_frm.doc.name || !cur_frm.doctype) {
      clearInfoCardField();
      return;
    }

    const frm: any = cur_frm;
    const isLocal = frm.doc.__islocal;
    const isNew = typeof frm.is_new === "function" ? frm.is_new() : false;
    const inPrint = typeof frm.in_print !== "undefined" ? frm.in_print : false;
    const inEmail = typeof frm.in_email !== "undefined" ? frm.in_email : false;
    const inPreview = typeof frm.in_preview !== "undefined" ? frm.in_preview : false;
    const inDialog = typeof frm.in_dialog !== "undefined" ? frm.in_dialog : false;
    const inCustomize = typeof frm.in_customize !== "undefined" ? frm.in_customize : false;
    if (isLocal || isNew || inPrint || inEmail || inPreview || inDialog || inCustomize) {
      clearInfoCardField();
      return;
    }

    const fld = frm.fields_dict?.["info_card"];
    if (!fld || !fld.$wrapper || typeof fld.$wrapper.html !== "function") {
      // Field not present in this form, nothing to do
      return;
    }

    // Loading state with centered spinner, clean visual
    try {
      fld.$wrapper.html(`
        <div id="frappe-info-card" class="d-flex flex-column justify-content-center align-items-center py-4" style="background:transparent;min-height:70px;">
          <span class="spinner-border spinner-border-sm text-primary" role="status" aria-hidden="true"></span>
          <span class="small text-muted mt-2">${__("Loading...")}</span>
        </div>
      `);
    } catch (_) { }

    const ticketName = frm.doc?.ticket_docname;
    if (!ticketName) {
      renderInfoCard(fld.$wrapper, null, null);
      return;
    }

    const fieldsToFetch: string[] = [
      "name",
      "workflow_state",
      "main_customer_email",
      "main_customer_name",
      "main_eqp_serial_no",
      "main_eqp_group",
      "main_eqp_model_ref",
      "main_eqp_family",
      "main_eqp_item_code",
      "main_eqp_error_version",
      "main_eqp_model",
      "service_partner_company",
      "main_eqp_mppt_number",
      "main_eqp_phase",
      "main_eqp_end_firmware",
      "main_eqp_type",
      "main_eqp_warehouse",
      "distributor",
      "main_uf_installation",
    ];

    let meta: any = await getTicketMeta();

    let data: any = null;
    try {
      const resp = await (frappe as any).db.get_value("Ticket", ticketName, fieldsToFetch);
      data = resp?.message || null;
    } catch (_) {
      data = null;
    }

    renderInfoCard(fld.$wrapper, meta, data);
  }
};

// Assign to frappe global object
Object.assign(frappe, { info_card });

// Hook global para refresh automático em todos os formulários
$(document).on('form-load form-refresh', function() {
  if ((frappe as any)?.info_card?.loadInfoCardField) {
    setTimeout(() => {
      (frappe as any).info_card.loadInfoCardField();
    }, 100);
  }
});

// Hook adicional usando frappe.ui.form.on para garantir compatibilidade
if ((frappe as any)?.ui?.form?.on) {
  const original_on = (frappe as any).ui.form.on;
  (frappe as any).ui.form.on = function (...args: any[]) {
    if (args.length > 1 && typeof args[1] === 'object') {
      const handlers = args[1];

      const original_refresh = handlers.refresh;
      handlers.refresh = function (frm: any) {
        if ((frappe as any)?.info_card?.loadInfoCardField) {
          (frappe as any).info_card.loadInfoCardField();
        }
        if (typeof original_refresh === 'function') {
          original_refresh.call(this, frm);
        }
      };

      const original_after_save = handlers.after_save;
      handlers.after_save = function (frm: any) {
        if ((frappe as any)?.info_card?.loadInfoCardField) {
          (frappe as any).info_card.loadInfoCardField();
        }
        if (typeof original_after_save === 'function') {
          original_after_save.call(this, frm);
        }
      };

      const original_on_cancel = handlers.on_cancel;
      handlers.on_cancel = function (frm: any) {
        clearInfoCardField();
        if (typeof original_on_cancel === 'function') {
          original_on_cancel.call(this, frm);
        }
      };

      const original_before_close = handlers.before_close;
      handlers.before_close = function (frm: any) {
        clearInfoCardField();
        if (typeof original_before_close === 'function') {
          original_before_close.call(this, frm);
        }
      };
    }
    // @ts-ignore
    return original_on.apply(this, args);
  };
}
