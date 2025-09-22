document.addEventListener('DOMContentLoaded', function() {
  const statusDiv = document.getElementById('status');
  const savedDataDiv = document.getElementById('savedData');

  // 自动抓取并保存数据
  async function autoSaveChargingData() {
    statusDiv.textContent = '正在抓取数据...';
    
    try {
      // 获取当前标签页
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      
      // 检查标签页是否加载完成
      if (tab.status !== 'complete') {
        throw new Error('页面尚未加载完成，请稍后再试');
      }

      // 注入内容脚本
      const results = await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        function: () => {
          const data = {
            charging_amount: 0,
            charging_count: 0,
            order_amount: 0,
            electricity_fee: 0,
            service_fee: 0
          };

          // 使用 TreeWalker 遍历文本节点
          const walker = document.createTreeWalker(
            document.body,
            NodeFilter.SHOW_TEXT,
            null,
            false
          );

          let node;
          while (node = walker.nextNode()) {
            const text = node.textContent.trim();
            
            // 查找充电电量
            if (text.includes('充电电量')) {
              const nextNode = walker.nextNode();
              if (nextNode) {
                const value = parseFloat(nextNode.textContent.trim());
                if (!isNaN(value)) {
                  // 充电电量保留4位小数
                  data.charging_amount = Number(value.toFixed(4));
                }
              }
            }
            // 查找充电次数
            else if (text.includes('充电次数')) {
              const nextNode = walker.nextNode();
              if (nextNode) {
                const value = parseInt(nextNode.textContent.trim());
                if (!isNaN(value)) {
                  data.charging_count = value;
                }
              }
            }
            // 查找订单应收金额
            else if (text.includes('订单应收金额')) {
              const nextNode = walker.nextNode();
              if (nextNode) {
                const value = parseFloat(nextNode.textContent.trim());
                if (!isNaN(value)) {
                  // 金额保留2位小数
                  data.order_amount = Number(value.toFixed(2));
                }
              }
            }
            // 查找订单应收电费
            else if (text.includes('订单应收电费')) {
              const nextNode = walker.nextNode();
              if (nextNode) {
                const value = parseFloat(nextNode.textContent.trim());
                if (!isNaN(value)) {
                  // 金额保留2位小数
                  data.electricity_fee = Number(value.toFixed(2));
                }
              }
            }
            // 查找订单应收服务费
            else if (text.includes('订单应收服务费')) {
              const nextNode = walker.nextNode();
              if (nextNode) {
                const value = parseFloat(nextNode.textContent.trim());
                if (!isNaN(value)) {
                  // 金额保留2位小数
                  data.service_fee = Number(value.toFixed(2));
                }
              }
            }
          }

          console.log('获取到的数据：', data);
          return data;
        }
      });

      if (!results || results.length === 0) {
        throw new Error('无法获取页面数据');
      }

      const response = results[0].result;
      
      // 检查response是否为null或undefined
      if (!response) {
        throw new Error('获取数据失败');
      }

      // 检查是否包含错误信息
      if (response.error) {
        throw new Error(response.error);
      }

      // 验证数据完整性
      const requiredFields = ['charging_amount', 'charging_count', 'order_amount', 'electricity_fee', 'service_fee'];
      for (const field of requiredFields) {
        if (typeof response[field] !== 'number') {
          throw new Error(`数据不完整: ${field} 无效`);
        }
      }

      // 更新表单字段
      const updateFormFields = (data) => {
        const fields = {
          'charging_amount': data.charging_amount,
          'charging_count': data.charging_count,
          'order_amount': data.order_amount,
          'electricity_fee': data.electricity_fee,
          'service_fee': data.service_fee
        };

        for (const [id, value] of Object.entries(fields)) {
          const element = document.getElementById(id);
          if (element) {
            element.value = value;
          } else {
            console.warn(`找不到元素: ${id}`);
          }
        }
      };

      // 更新表单字段
      updateFormFields(response);

      // 发送数据到服务器
      const serverResponse = await fetch('http://localhost:5000/api/save', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(response)
      });

      const result = await serverResponse.json();

      if (result.success) {
        statusDiv.textContent = '数据保存成功！';
        // 显示保存的数据
        displaySavedData(response);
      } else {
        throw new Error(result.message || '保存失败');
      }
    } catch (error) {
      console.error('Error:', error);
      statusDiv.textContent = '保存失败：' + (error.message || '未知错误');
    }
  }

  // 显示保存的数据
  function displaySavedData(data) {
    const dataHtml = `
      <div class="data-item">
        <strong>充电电量：</strong>${data.charging_amount.toFixed(4)} 度<br>
        <strong>充电次数：</strong>${data.charging_count} 单<br>
        <strong>订单应收金额：</strong>${data.order_amount.toFixed(2)} 元<br>
        <strong>订单应收电费：</strong>${data.electricity_fee.toFixed(2)} 元<br>
        <strong>订单应收服务费：</strong>${data.service_fee.toFixed(2)} 元<br>
        <strong>记录时间：</strong>${new Date().toLocaleString()}
      </div>
    `;
    
    savedDataDiv.innerHTML = dataHtml;
    savedDataDiv.style.display = 'block';
  }

  // 查看历史记录
  async function viewRecords() {
    try {
      const response = await fetch('http://localhost:5000/api/records');
      if (!response.ok) {
        throw new Error('服务器响应错误');
      }
      
      const result = await response.json();
      const records = result.data || [];

      if (records.length === 0) {
        savedDataDiv.innerHTML = '<p>暂无历史记录</p>';
      } else {
        const dataHtml = records.map(record => `
          <div class="data-item">
            <strong>充电电量：</strong>${Number(record.charging_amount).toFixed(4)} 度<br>
            <strong>充电次数：</strong>${record.charging_count} 单<br>
            <strong>订单应收金额：</strong>${Number(record.order_amount).toFixed(2)} 元<br>
            <strong>订单应收电费：</strong>${Number(record.electricity_fee).toFixed(2)} 元<br>
            <strong>订单应收服务费：</strong>${Number(record.service_fee).toFixed(2)} 元<br>
            <strong>记录时间：</strong>${new Date(record.created_at).toLocaleString()}
          </div>
        `).join('');
        
        savedDataDiv.innerHTML = dataHtml;
      }

      savedDataDiv.style.display = 'block';
      statusDiv.textContent = '';
    } catch (error) {
      console.error('Error:', error);
      statusDiv.textContent = '获取记录失败：' + (error.message || '未知错误');
    }
  }

  // 添加事件监听器
  document.getElementById('viewRecords').addEventListener('click', viewRecords);

  // 页面加载时自动抓取数据
  autoSaveChargingData();
}); 